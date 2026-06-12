#!/usr/bin/env python3
"""
DockerObs — Docker Monitoring & Management Web App
Autoria: Pedro Reis · github.com/PedroHenriqueBRO
"""
from __future__ import annotations

import json
import logging
import os
import subprocess
import threading
import time
import glob as glob_mod
import shlex

import eventlet
eventlet.monkey_patch()

from flask import Flask, jsonify, request, send_from_directory
from flask_socketio import SocketIO, emit

app = Flask(__name__)
app.config['SECRET_KEY'] = 'dockerobs-secret'
socketio = SocketIO(app, cors_allowed_origins='*', async_mode='eventlet')

# ── Logging ──────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO, format='🐳 %(asctime)s %(levelname)s: %(message)s', datefmt='%H:%M:%S')
log = logging.getLogger(__name__)

# ── Frontend dist path (React build) ────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIST = os.path.join(BASE_DIR, 'frontend', 'dist')

# ── Config ──────────────────────────────────────────────────────────────
CONFIG_PATH = os.path.expanduser('~/.dockerobs_config.json')
DEFAULT_ROOT = os.path.expanduser('~/DockerObsRoot')
CONFIG = {}

def load_config():
    global CONFIG
    if os.path.exists(CONFIG_PATH):
        with open(CONFIG_PATH) as f:
            CONFIG = json.load(f)
    else:
        CONFIG = {'root_path': DEFAULT_ROOT}
        save_config()
    ensure_docker_dirs()

def save_config():
    with open(CONFIG_PATH, 'w') as f:
        json.dump(CONFIG, f, indent=2)

def ensure_docker_dirs():
    root = CONFIG.get('root_path', DEFAULT_ROOT)
    for sub in ['DockerFiles', 'DockerCompose', 'DockerSwarm']:
        os.makedirs(os.path.join(root, sub), exist_ok=True)

def get_base_dir(section):
    root = CONFIG.get('root_path', DEFAULT_ROOT)
    mapping = {
        'dockerfile': 'DockerFiles',
        'compose': 'DockerCompose',
        'swarm': 'DockerSwarm',
    }
    return os.path.join(root, mapping.get(section, ''))

def safe_path(base, user_path):
    """Ensure user_path stays within base directory."""
    full = os.path.normpath(os.path.join(base, user_path))
    if not full.startswith(os.path.normpath(base)):
        return None
    return full

load_config()

# ── Helper: run docker command ──────────────────────────────────────────
def docker_run(cmd_list, timeout=30):
    try:
        result = subprocess.run(
            cmd_list, capture_output=True, text=True, timeout=timeout
        )
        if result.returncode != 0:
            return {'ok': False, 'error': result.stderr.strip(), 'output': ''}
        return {'ok': True, 'output': result.stdout.strip(), 'error': ''}
    except subprocess.TimeoutExpired:
        return {'ok': False, 'error': 'Command timed out', 'output': ''}
    except FileNotFoundError:
        return {'ok': False, 'error': 'docker command not found. Is Docker installed?', 'output': ''}


def docker_run_streaming(cmd_list, socketio_event, room=None):
    """Run a command and emit each line via Socket.IO."""
    try:
        process = subprocess.Popen(
            cmd_list, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True, bufsize=1
        )
        for line in iter(process.stdout.readline, ''):
            if line:
                data = {'line': line.rstrip(), 'done': False}
                if room:
                    socketio.emit(socketio_event, data, to=room)
                else:
                    socketio.emit(socketio_event, data)
        process.wait()
        data = {'line': '', 'done': True, 'exit_code': process.returncode}
        if room:
            socketio.emit(socketio_event, data, to=room)
        else:
            socketio.emit(socketio_event, data)
    except Exception as e:
        data = {'line': f'Error: {e}', 'done': True, 'exit_code': 1}
        if room:
            socketio.emit(socketio_event, data, to=room)
        else:
            socketio.emit(socketio_event, data)


# ── Docker Stats Thread ─────────────────────────────────────────────────
stats_clients = set()
_stats_idle_logged = 0.0

def stats_worker():
    log.info('stats_worker iniciada — polling docker stats a cada 2s')
    while True:
        try:
            if stats_clients:
                result = docker_run(
                    ['docker', 'stats', '--no-stream', '--format', '{{json .}}']
                )
                if result['ok'] and result['output']:
                    containers = []
                    for line in result['output'].split('\n'):
                        line = line.strip()
                        if line:
                            try:
                                containers.append(json.loads(line))
                            except json.JSONDecodeError:
                                log.warning('stats: linha ignorada (JSON inválido): %s', line[:80])
                    log.info('stats: %d containers, %d clientes', len(containers), len(stats_clients))
                    socketio.emit('stats:update', containers)
                elif result['ok'] and not result['output']:
                    # Comando ok, mas nenhum container rodando — emite vazio p/ frontend saber
                    log.info('stats: sem output (nenhum container rodando?)')
                    socketio.emit('stats:update', [])
                else:
                    log.error('stats: comando falhou — %s', result.get('error', 'erro desconhecido'))
            else:
                # Nenhum cliente inscrito — só logar a cada ~30s
                global _stats_idle_logged
                now = time.time()
                if now - _stats_idle_logged > 30:
                    _stats_idle_logged = now
                    log.debug('stats: aguardando clientes...')
        except Exception as e:
            log.exception('stats_worker: erro inesperado — %s', e)
        time.sleep(2)

# Inicia stats_worker quando o primeiro cliente conectar
# (start_background_task no módulo pode executar antes do eventlet hub estar ativo)
_stats_started = False

# ── HTOP Thread ─────────────────────────────────────────────────────────
htop_clients = set()
_htop_started = False

def htop_worker():
    """Executa top -b -n 1 a cada 2s e emite saída crua via Socket.IO."""
    log.info('process_worker iniciada — polling top a cada 2s')
    while True:
        try:
            if htop_clients:
                result = docker_run(['top', '-b', '-n', '1'])
                if result['ok'] and result['output']:
                    socketio.emit('htop:update', {'output': result['output']})
                elif result['ok'] and not result['output']:
                    socketio.emit('htop:update', {'output': '(sem saída — nenhum processo?)'})
                else:
                    log.error('process_worker: comando falhou — %s', result.get('error', 'erro desconhecido'))
            else:
                pass
        except Exception as e:
            log.exception('htop_worker: erro inesperado — %s', e)
        time.sleep(2)

# ── Container Logs Workers ──────────────────────────────────────────────
log_subscribers: dict[str, set] = {}
log_workers: dict[str, threading.Thread] = {}
log_processes: dict[str, subprocess.Popen] = {}  # rastrear processos para kill
_log_lock = threading.Lock()

# ── Docker Exec Session ─────────────────────────────────────────────────
exec_sessions: dict[str, dict] = {}  # sid -> {container, process, shell}
_exec_lock = threading.Lock()


def exec_worker(sid: str, container: str, shell: str):
    """Mantém sessão docker exec -it com PTY real, lê stdout e emite via Socket.IO.

    Usa buffer com flush a cada 30ms para evitar explosão de eventos Socket.IO
    quando o output chega token a token (ex: CLI agents como Hermes).
    """
    import pty as pty_mod
    import os as os_mod
    import select as select_mod
    import struct as struct_mod
    import fcntl as fcntl_mod
    import termios as termios_mod
    import time as time_mod

    log.info('exec_worker iniciada para %s via %s (PTY)', container, shell)
    master_fd = None
    process = None
    try:
        # Cria um pseudo-terminal real
        master_fd, slave_fd = pty_mod.openpty()
        process = subprocess.Popen(
            ['docker', 'exec', '-it', '-e', 'TERM=xterm-256color', container, shell],
            stdin=slave_fd, stdout=slave_fd, stderr=slave_fd,
            close_fds=True, preexec_fn=os_mod.setsid
        )
        os_mod.close(slave_fd)

        with _exec_lock:
            if sid in exec_sessions:
                exec_sessions[sid]['process'] = process
                exec_sessions[sid]['master_fd'] = master_fd

        # Leitura não-bloqueante do PTY com buffer temporizado
        # Evita emitir evento Socket.IO por caractere durante output de CLI agents
        def reader():
            nonlocal master_fd
            buf = ''
            last_flush = time_mod.time()
            MIN_FLUSH_INTERVAL = 0.03  # 30ms — imperceptível ao olho humano
            MAX_BUF_BEFORE_FLUSH = 1024
            try:
                while True:
                    r, _, _ = select_mod.select([master_fd], [], [], 0.05)
                    now = time_mod.time()
                    if r:
                        data = os_mod.read(master_fd, 4096)
                        if not data:
                            break
                        buf += data.decode('utf-8', errors='replace')
                        # Flush se acumulou suficiente OU passou o intervalo mínimo
                        if len(buf) >= MAX_BUF_BEFORE_FLUSH or (now - last_flush) >= MIN_FLUSH_INTERVAL:
                            if buf:
                                socketio.emit('exec:output', {
                                    'data': buf, 'done': False,
                                }, to=sid)
                                buf = ''
                                last_flush = now
                    else:
                        # Timeout do select — flush qualquer residual
                        if buf and (now - last_flush) >= MIN_FLUSH_INTERVAL:
                            socketio.emit('exec:output', {
                                'data': buf, 'done': False,
                            }, to=sid)
                            buf = ''
                            last_flush = now
                        if process is not None and process.poll() is not None:
                            break
            except (OSError, ValueError, TypeError):
                pass
            finally:
                # Flush residual antes de fechar
                if buf:
                    socketio.emit('exec:output', {
                        'data': buf, 'done': False,
                    }, to=sid)
                try:
                    os_mod.close(master_fd)
                except (OSError, TypeError):
                    pass
                socketio.emit('exec:output', {'data': '', 'done': True}, to=sid)

        reader_thread = threading.Thread(target=reader, daemon=True)
        reader_thread.start()
        reader_thread.join()
    except Exception as e:
        log.error('exec_worker(%s): erro — %s', container, e)
        socketio.emit('exec:output', {'data': f'Error: {e}\r\n', 'done': True}, to=sid)
    finally:
        with _exec_lock:
            exec_sessions.pop(sid, None)
        if process:
            try:
                process.kill()
            except Exception:
                pass

def logs_worker(container_name: str):
    """Executa docker logs --tail 100 -f e emite linhas para subscribers do container."""
    log.info('logs_worker iniciada para container: %s', container_name)
    process = None
    try:
        process = subprocess.Popen(
            ['docker', 'logs', '--tail', '100', '-f', container_name],
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True, bufsize=1
        )
        with _log_lock:
            log_processes[container_name] = process
        for line in iter(process.stdout.readline, ''):
            with _log_lock:
                if container_name not in log_subscribers or not log_subscribers[container_name]:
                    process.kill()
                    break
                line_text = line.rstrip()
                for sid in list(log_subscribers[container_name]):
                    socketio.emit('logs:line', {
                        'container': container_name,
                        'line': line_text,
                    }, to=sid)
        process.wait()
    except Exception as e:
        log.error('logs_worker(%s): erro — %s', container_name, e)
    finally:
        with _log_lock:
            log_workers.pop(container_name, None)
            log_processes.pop(container_name, None)


# ── Routes ──────────────────────────────────────────────────────────────

@app.route('/')
def index():
    return send_from_directory(FRONTEND_DIST, 'index.html')


@app.route('/assets/<path:filename>')
def frontend_assets(filename):
    return send_from_directory(FRONTEND_DIST, f'assets/{filename}')


# ── Config API ──────────────────────────────────────────────────────────

@app.route('/api/config', methods=['GET', 'POST'])
def api_config():
    if request.method == 'POST':
        data = request.get_json(force=True)
        if 'root_path' in data:
            CONFIG['root_path'] = data['root_path']
            save_config()
            ensure_docker_dirs()
        return jsonify({'ok': True, 'config': CONFIG})
    return jsonify({'ok': True, 'config': CONFIG})


# ── Docker Command API ──────────────────────────────────────────────────

@app.route('/api/docker/ps')
def docker_ps():
    result = docker_run(['docker', 'ps', '--format', '{{json .}}'])
    return jsonify(result)


@app.route('/api/docker/ps-running')
def docker_ps_running():
    result = docker_run(['docker', 'ps', '--filter', 'status=running', '--format', '{{json .}}'])
    return jsonify(result)


@app.route('/api/docker/ps-all')
def docker_ps_all():
    result = docker_run(['docker', 'container', 'ls', '-a', '--format', '{{json .}}'])
    return jsonify(result)


@app.route('/api/docker/images')
def docker_images():
    result = docker_run(['docker', 'image', 'ls', '--format', '{{json .}}'])
    return jsonify(result)


@app.route('/api/docker/volumes')
def docker_volumes():
    result = docker_run(['docker', 'volume', 'ls', '--format', '{{json .}}'])
    return jsonify(result)


@app.route('/api/docker/networks')
def docker_networks():
    result = docker_run(['docker', 'network', 'ls', '--format', '{{json .}}'])
    return jsonify(result)


@app.route('/api/docker/start', methods=['POST'])
def docker_start():
    data = request.get_json(force=True)
    container = data.get('container', '')
    result = docker_run(['docker', 'start', container])
    return jsonify(result)


@app.route('/api/docker/stop', methods=['POST'])
def docker_stop():
    data = request.get_json(force=True)
    container = data.get('container', '')
    result = docker_run(['docker', 'stop', container])
    return jsonify(result)


@app.route('/api/docker/remove', methods=['POST'])
def docker_remove():
    data = request.get_json(force=True)
    rtype = data.get('type', 'container')
    name = data.get('name', '')
    if rtype == 'container':
        result = docker_run(['docker', 'rm', name])
    elif rtype == 'image':
        result = docker_run(['docker', 'image', 'rm', name])
    elif rtype == 'volume':
        result = docker_run(['docker', 'volume', 'rm', name])
    elif rtype == 'network':
        result = docker_run(['docker', 'network', 'rm', name])
    else:
        result = {'ok': False, 'error': f'Unknown type: {rtype}', 'output': ''}
    return jsonify(result)


@app.route('/api/docker/inspect', methods=['POST'])
def docker_inspect():
    data = request.get_json(force=True)
    itype = data.get('type', 'container')
    name = data.get('name', '')
    result = docker_run(['docker', 'inspect', '--type', itype, name])
    # Try to parse as JSON for pretty display
    if result['ok'] and result['output']:
        try:
            parsed = json.loads(result['output'])
            result['parsed'] = parsed
        except json.JSONDecodeError:
            pass
    return jsonify(result)


@app.route('/api/docker/swarm-nodes')
def docker_swarm_nodes():
    result = docker_run(['docker', 'node', 'ls', '--format', '{{json .}}'])
    return jsonify(result)


@app.route('/api/docker/swarm-token')
def docker_swarm_token():
    role = request.args.get('role', 'worker')
    if role not in ('worker', 'manager'):
        return jsonify({'ok': False, 'error': 'role must be "worker" or "manager"'})
    result = docker_run(['docker', 'swarm', 'join-token', role])
    return jsonify(result)


@app.route('/api/docker/swarm-node-promote-demote', methods=['POST'])
def docker_swarm_node_promote_demote():
    data = request.get_json(force=True)
    action = data.get('action', '')
    hostname = data.get('hostname', '')
    if action not in ('promote', 'demote'):
        return jsonify({'ok': False, 'error': 'action must be "promote" or "demote"'})
    if not hostname:
        return jsonify({'ok': False, 'error': 'hostname is required'})
    result = docker_run(['docker', 'node', action, hostname])
    return jsonify(result)


@app.route('/api/docker/service-scale', methods=['POST'])
def docker_service_scale():
    data = request.get_json(force=True)
    service = data.get('service', '')
    replicas = data.get('replicas', '')
    if not service or not replicas:
        return jsonify({'ok': False, 'error': 'service and replicas are required'})
    result = docker_run(['docker', 'service', 'scale', f'{service}={replicas}'])
    return jsonify(result)


@app.route('/api/docker/service-update-image', methods=['POST'])
def docker_service_update_image():
    data = request.get_json(force=True)
    service = data.get('service', '')
    image = data.get('image', '')
    if not service or not image:
        return jsonify({'ok': False, 'error': 'service and image are required'})
    log.info('docker service update --detach --force --image %s %s', image, service)
    result = docker_run(['docker', 'service', 'update', '--detach', '--force', '--image', image, service])
    return jsonify(result)


@app.route('/api/docker/services')
def docker_services():
    result = docker_run(['docker', 'service', 'ls', '--format', '{{json .}}'])
    return jsonify(result)


@app.route('/api/docker/service-ps')
def docker_service_ps():
    service = request.args.get('service', '')
    if not service:
        return jsonify({'ok': False, 'error': 'service name is required'})
    result = docker_run(['docker', 'service', 'ps', '--format', '{{json .}}', service])
    return jsonify(result)


@app.route('/api/docker/swarm-init', methods=['POST'])
def docker_swarm_init():
    result = docker_run(['docker', 'swarm', 'init'])
    return jsonify(result)


@app.route('/api/docker/swarm-leave', methods=['POST'])
def docker_swarm_leave():
    result = docker_run(['docker', 'swarm', 'leave', '--force'])
    return jsonify(result)


@app.route('/api/docker/stack-services')
def docker_stack_services():
    name = request.args.get('name', '')
    if not name:
        return jsonify({'ok': False, 'error': 'stack name is required'})
    result = docker_run(['docker', 'stack', 'services', name, '--format', '{{json .}}'])
    return jsonify(result)


@app.route('/api/docker/stack-ls')
def docker_stack_ls():
    result = docker_run(['docker', 'stack', 'ls', '--format', '{{json .}}'])
    return jsonify(result)


@app.route('/api/docker/stack-rm', methods=['POST'])
def docker_stack_rm():
    data = request.get_json(force=True)
    name = data.get('name', '')
    if not name:
        return jsonify({'ok': False, 'error': 'stack name is required'})
    result = docker_run(['docker', 'stack', 'rm', name])
    return jsonify(result)


@app.route('/api/docker/service-remove', methods=['POST'])
def docker_service_remove():
    data = request.get_json(force=True)
    service = data.get('service', '')
    if not service:
        return jsonify({'ok': False, 'error': 'service name is required'})
    result = docker_run(['docker', 'service', 'rm', service])
    return jsonify(result)


@app.route('/api/files/remove', methods=['POST'])
def files_remove():
    data = request.get_json(force=True)
    section = data.get('section', 'dockerfile')
    subpath = data.get('path', '')
    recursive = data.get('recursive', False)
    base = get_base_dir(section)
    target = safe_path(base, subpath)
    if not target:
        return jsonify({'ok': False, 'error': 'Path outside allowed directory'})
    try:
        if os.path.isdir(target):
            if recursive:
                import shutil
                shutil.rmtree(target)
            else:
                os.rmdir(target)
        elif os.path.isfile(target):
            os.remove(target)
        else:
            return jsonify({'ok': False, 'error': 'Path does not exist'})
        return jsonify({'ok': True})
    except OSError as e:
        return jsonify({'ok': False, 'error': str(e)})
    except Exception as e:
        return jsonify({'ok': False, 'error': str(e)})


# ── Swarm Topology API ─────────────────────────────────────────────────

@app.route('/api/docker/swarm-topology')
def docker_swarm_topology():
    nodes_result = docker_run(['docker', 'node', 'ls', '--format', '{{json .}}'])
    nodes = []
    if nodes_result['ok'] and nodes_result['output']:
        for l in nodes_result['output'].split('\n'):
            l = l.strip()
            if l:
                try:
                    nodes.append(json.loads(l))
                except json.JSONDecodeError:
                    pass

    svc_result = docker_run(['docker', 'service', 'ls', '--format', '{{json .}}'])
    raw_services = []
    if svc_result['ok'] and svc_result['output']:
        for l in svc_result['output'].split('\n'):
            l = l.strip()
            if l:
                try:
                    raw_services.append(json.loads(l))
                except json.JSONDecodeError:
                    pass

    services = []
    for s in raw_services:
        sname = s.get('Name', '')
        networks = []
        if sname:
            insp = docker_run(['docker', 'service', 'inspect', sname])
            if insp['ok'] and insp['output']:
                try:
                    parsed = json.loads(insp['output'])
                    if isinstance(parsed, list) and len(parsed) > 0:
                        # Collect network IDs de Spec.Networks e Endpoint.VirtualIPs
                        seen_ids = set()
                        net_ids = []

                        # Spec.Networks (configurado no deploy)
                        spec = parsed[0].get('Spec', {})
                        for n in spec.get('Networks', []):
                            tid = n.get('Target', '')
                            if tid and tid not in seen_ids:
                                seen_ids.add(tid)
                                net_ids.append(tid)

                        # Endpoint.VirtualIPs (redes reais com IP atribuído — mais confiável)
                        ep = parsed[0].get('Endpoint', {})
                        for vip in ep.get('VirtualIPs', []):
                            nid = vip.get('NetworkID', '')
                            if nid and nid not in seen_ids:
                                seen_ids.add(nid)
                                net_ids.append(nid)

                        for net_id in net_ids:
                            net_insp = docker_run(['docker', 'network', 'inspect', net_id, '--format', '{{.Name}}'])
                            if net_insp['ok'] and net_insp['output']:
                                networks.append(net_insp['output'].strip())
                            else:
                                networks.append(net_id[:12])
                except (json.JSONDecodeError, KeyError, IndexError):
                    pass
        services.append({
            'ID': s.get('ID', ''),
            'Name': sname,
            'Mode': s.get('Mode', ''),
            'Replicas': s.get('Replicas', ''),
            'Image': s.get('Image', ''),
            'Ports': s.get('Ports', ''),
            'Networks': networks,
        })

    tasks = []
    for s in raw_services:
        sname = s.get('Name', '')
        if not sname:
            continue
        ps = docker_run(['docker', 'service', 'ps', '--format', '{{json .}}', sname])
        if ps['ok'] and ps['output']:
            for l in ps['output'].split('\n'):
                l = l.strip()
                if l:
                    try:
                        t = json.loads(l)
                        t['ServiceName'] = sname
                        tasks.append(t)
                    except json.JSONDecodeError:
                        pass

    net_result = docker_run(['docker', 'network', 'ls', '--filter', 'scope=swarm', '--format', '{{json .}}'])
    networks = []
    if net_result['ok'] and net_result['output']:
        for l in net_result['output'].split('\n'):
            l = l.strip()
            if l:
                try:
                    networks.append(json.loads(l))
                except json.JSONDecodeError:
                    pass

    return jsonify({'ok': True, 'nodes': nodes, 'services': services, 'tasks': tasks, 'networks': networks})


# ── File API ────────────────────────────────────────────────────────────

@app.route('/api/files/list')
def files_list():
    section = request.args.get('section', 'dockerfile')
    subpath = request.args.get('path', '')
    base = get_base_dir(section)
    target = safe_path(base, subpath)
    if not target:
        return jsonify({'ok': False, 'error': 'Path outside allowed directory'})

    try:
        entries = []
        for name in sorted(os.listdir(target)):
            full = os.path.join(target, name)
            entries.append({
                'name': name,
                'is_dir': os.path.isdir(full),
                'size': os.path.getsize(full) if os.path.isfile(full) else 0,
            })
        return jsonify({'ok': True, 'entries': entries, 'pwd': os.path.relpath(target, base), 'base_path': base})
    except Exception as e:
        return jsonify({'ok': False, 'error': str(e)})


@app.route('/api/files/read')
def files_read():
    section = request.args.get('section', 'dockerfile')
    subpath = request.args.get('path', '')
    base = get_base_dir(section)
    target = safe_path(base, subpath)
    if not target:
        return jsonify({'ok': False, 'error': 'Path outside allowed directory'})
    if not os.path.isfile(target):
        return jsonify({'ok': False, 'error': 'Not a file'})
    try:
        with open(target) as f:
            content = f.read()
        return jsonify({'ok': True, 'content': content})
    except Exception as e:
        return jsonify({'ok': False, 'error': str(e)})


@app.route('/api/files/save', methods=['POST'])
def files_save():
    data = request.get_json(force=True)
    section = data.get('section', 'dockerfile')
    subpath = data.get('path', '')
    content = data.get('content', '')
    base = get_base_dir(section)
    target = safe_path(base, subpath)
    if not target:
        return jsonify({'ok': False, 'error': 'Path outside allowed directory'})
    try:
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with open(target, 'w') as f:
            f.write(content)
        return jsonify({'ok': True})
    except Exception as e:
        return jsonify({'ok': False, 'error': str(e)})


@app.route('/api/files/mkdir', methods=['POST'])
def files_mkdir():
    data = request.get_json(force=True)
    section = data.get('section', 'dockerfile')
    subpath = data.get('path', '')
    base = get_base_dir(section)
    target = safe_path(base, subpath)
    if not target:
        return jsonify({'ok': False, 'error': 'Path outside allowed directory'})
    try:
        os.makedirs(target, exist_ok=True)
        return jsonify({'ok': True})
    except Exception as e:
        return jsonify({'ok': False, 'error': str(e)})


@app.route('/api/files/create', methods=['POST'])
def files_create():
    data = request.get_json(force=True)
    section = data.get('section', 'dockerfile')
    subpath = data.get('path', '')
    template_key = data.get('template', '')
    base = get_base_dir(section)
    target = safe_path(base, subpath)
    if not target:
        return jsonify({'ok': False, 'error': 'Path outside allowed directory'})
    if os.path.exists(target):
        return jsonify({'ok': False, 'error': 'File already exists'})

    templates = {
        'dockerfile': '',
        'compose': '',
        'swarm': '',
    }
    content = templates.get(template_key, '')
    try:
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with open(target, 'w') as f:
            f.write(content)
        return jsonify({'ok': True})
    except Exception as e:
        return jsonify({'ok': False, 'error': str(e)})


# ── Docker Exec Socket.IO Events ─────────────────────────────────────

@socketio.on('exec:start')
def handle_exec_start(data):
    """Inicia sessão bash/sh interativa em um container."""
    container = data.get('container', '')
    shell = data.get('shell', 'bash')
    if not container:
        emit('exec:output', {'data': '❌ Container name required\r\n', 'done': True})
        return
    with _exec_lock:
        if request.sid in exec_sessions:
            old = exec_sessions[request.sid].get('process')
            if old:
                try:
                    old.kill()
                except Exception:
                    pass
        exec_sessions[request.sid] = {'container': container, 'process': None, 'shell': shell}
    thread = threading.Thread(target=exec_worker, args=(request.sid, container, shell), daemon=True)
    thread.start()


@socketio.on('exec:input')
def handle_exec_input(data):
    """Envia keystrokes para a sessão interativa via PTY."""
    text = data.get('text', '')
    with _exec_lock:
        session = exec_sessions.get(request.sid)
        if session and session.get('master_fd'):
            try:
                # xterm.js já envia \r no Enter — não adicionar \n extra
                os.write(session['master_fd'], text.encode())
            except Exception:
                pass


@socketio.on('exec:stop')
def handle_exec_stop():
    """Mata a sessão interativa atual e fecha o PTY."""
    with _exec_lock:
        session = exec_sessions.pop(request.sid, None)
        if session:
            if session.get('process'):
                try:
                    session['process'].kill()
                except Exception:
                    pass
            if session.get('master_fd'):
                try:
                    os.close(session['master_fd'])
                except Exception:
                    pass


@socketio.on('exec:resize')
def handle_exec_resize(data):
    """Atualiza as dimensões do PTY quando o terminal do navegador redimensiona."""
    cols = data.get('cols', 80)
    rows = data.get('rows', 24)
    with _exec_lock:
        session = exec_sessions.get(request.sid)
        if session and session.get('master_fd'):
            try:
                import struct as _s
                import fcntl as _f
                import termios as _t
                winsz = _s.pack('HHHH', rows, cols, 0, 0)
                _f.ioctl(session['master_fd'], _t.TIOCSWINSZ, winsz)
            except Exception:
                pass


@socketio.on('exec:command')
def handle_exec_command(data):
    """Executa um comando único dentro do container e retorna output."""
    container = data.get('container', '')
    command = data.get('command', '')
    if not container or not command:
        emit('exec:output', {'data': '❌ Container and command required\r\n', 'done': True})
        return
    sid = request.sid
    thread = threading.Thread(
        target=docker_run_streaming,
        args=(['docker', 'exec', container] + shlex.split(command), 'exec:output', sid),
        daemon=True
    )
    thread.start()


# ── Build, Compose e Deploy com Streaming ────────────────────────────────

@socketio.on('build:start')
def handle_build_start(data):
    """Executa docker build com streaming de saída via build:output."""
    section = data.get('section', 'dockerfile')
    workdir = data.get('workdir', '')
    tag = data.get('tag', '')
    raw_dockerfile = data.get('dockerfile', '')
    raw_context = data.get('context', '')
    base = get_base_dir(section)

    # workdir é sempre relativo à base (vem do filePath do editor)
    build_dir = safe_path(base, workdir) if workdir else base
    if not build_dir:
        emit('build:output', {'line': '❌ Invalid build directory', 'done': True, 'exit_code': 1})
        return

    # Context: path absoluto (fora da base) ou relativo (resolvido contra a base)
    if raw_context:
        if raw_context.startswith('/'):
            context_dir = raw_context  # path absoluto fora da base
        else:
            context_dir = safe_path(base, raw_context)
    else:
        context_dir = build_dir
    if not context_dir or not os.path.isdir(context_dir):
        emit('build:output', {'line': f'❌ Context directory not found: {context_dir}', 'done': True, 'exit_code': 1})
        return

    cmd = ['docker', 'build']
    if raw_dockerfile:
        if raw_dockerfile.startswith('/'):
            df_path = raw_dockerfile  # path absoluto
        else:
            df_path = safe_path(context_dir, raw_dockerfile)
        if df_path and os.path.isfile(df_path):
            cmd.extend(['-f', df_path])
        else:
            emit('build:output', {'line': f'❌ Dockerfile not found: {df_path}', 'done': True, 'exit_code': 1})
            return
    if tag:
        cmd.extend(['-t', tag])
    cmd.append('.')

    sid = request.sid

    def run():
        original_cwd = os.getcwd()
        try:
            os.chdir(context_dir)
            docker_run_streaming(cmd, 'build:output', sid)
        finally:
            os.chdir(original_cwd)

    thread = threading.Thread(target=run, daemon=True)
    thread.start()


@socketio.on('compose:up')
def handle_compose_up(data):
    """Executa docker compose -f <file> up com streaming via compose:output."""
    file = data.get('file', '')
    flags = data.get('flags', {})
    base = get_base_dir('compose')
    compose_path = safe_path(base, file)
    if not compose_path:
        emit('compose:output', {'line': '❌ Invalid compose file path', 'done': True, 'exit_code': 1})
        return

    cmd = ['docker', 'compose', '-f', compose_path, 'up']
    if flags.get('d'):
        cmd.append('-d')
    if flags.get('build'):
        cmd.append('--build')
    if flags.get('force_recreate'):
        cmd.append('--force-recreate')

    sid = request.sid
    thread = threading.Thread(
        target=docker_run_streaming,
        args=(cmd, 'compose:output', sid),
        daemon=True
    )
    thread.start()


@socketio.on('compose:down')
def handle_compose_down(data):
    """Executa docker compose -f <file> down com streaming via compose:output."""
    file = data.get('file', '')
    base = get_base_dir('compose')
    compose_path = safe_path(base, file)
    if not compose_path:
        emit('compose:output', {'line': '❌ Invalid compose file path', 'done': True, 'exit_code': 1})
        return

    cmd = ['docker', 'compose', '-f', compose_path, 'down']

    sid = request.sid
    thread = threading.Thread(
        target=docker_run_streaming,
        args=(cmd, 'compose:output', sid),
        daemon=True
    )
    thread.start()


@socketio.on('deploy:start')
def handle_deploy_start(data):
    """Executa docker stack deploy -c <file> <stack_name> com streaming via deploy:output."""
    file = data.get('file', '')
    stack_name = data.get('stack_name', '')
    if not stack_name:
        emit('deploy:output', {'line': '❌ Stack name is required', 'done': True, 'exit_code': 1})
        return

    base = get_base_dir('swarm')
    deploy_path = safe_path(base, file)
    if not deploy_path:
        emit('deploy:output', {'line': '❌ Invalid compose file path', 'done': True, 'exit_code': 1})
        return

    cmd = ['docker', 'stack', 'deploy', '-c', deploy_path, stack_name]

    sid = request.sid
    thread = threading.Thread(
        target=docker_run_streaming,
        args=(cmd, 'deploy:output', sid),
        daemon=True
    )
    thread.start()


# ── Socket.IO Events ────────────────────────────────────────────────────

@socketio.on('connect')
def handle_connect():
    global _stats_started, _htop_started
    if not _stats_started:
        _stats_started = True
        log.info('primeiro cliente conectou — iniciando stats_worker')
        socketio.start_background_task(stats_worker)
    if not _htop_started:
        _htop_started = True
        log.info('iniciando htop_worker')
        socketio.start_background_task(htop_worker)


@socketio.on('stats:subscribe')
def stats_subscribe():
    stats_clients.add(request.sid)


@socketio.on('stats:unsubscribe')
def stats_unsubscribe():
    stats_clients.discard(request.sid)


@socketio.on('htop:subscribe')
def htop_subscribe():
    htop_clients.add(request.sid)


@socketio.on('htop:unsubscribe')
def htop_unsubscribe():
    htop_clients.discard(request.sid)


# ── Container Logs ──────────────────────────────────────────────────────

@socketio.on('logs:subscribe')
def logs_subscribe(data):
    container = data.get('container', '')
    if not container:
        return
    with _log_lock:
        if container not in log_subscribers:
            log_subscribers[container] = set()
        log_subscribers[container].add(request.sid)

        if container in log_processes and log_processes[container]:
            log.info('logs: matando worker anterior de %s para reiniciar com --tail 100', container)
            try:
                log_processes[container].kill()
            except Exception:
                pass
        if container in log_workers:
            del log_workers[container]

        t = threading.Thread(target=logs_worker, args=(container,), daemon=True)
        log_workers[container] = t
        t.start()


@socketio.on('logs:unsubscribe')
def logs_unsubscribe(data):
    container = data.get('container', '')
    with _log_lock:
        if container in log_subscribers:
            log_subscribers[container].discard(request.sid)
            if not log_subscribers[container]:
                del log_subscribers[container]


@socketio.on('disconnect')
def handle_disconnect():
    stats_clients.discard(request.sid)
    htop_clients.discard(request.sid)
    with _log_lock:
        for container, sids in list(log_subscribers.items()):
            sids.discard(request.sid)
            if not sids:
                del log_subscribers[container]
    with _exec_lock:
        session = exec_sessions.pop(request.sid, None)
        if session and session.get('process'):
            try:
                session['process'].kill()
            except Exception:
                pass


# ── Main ────────────────────────────────────────────────────────────────
if __name__ == '__main__':
    print('🐳 DockerObs starting on http://0.0.0.0:5050')
    print(f'   Root path: {CONFIG.get("root_path", DEFAULT_ROOT)}')
    print(f'   Autoria: Pedro Reis · github.com/PedroHenriqueBRO')
    socketio.run(app, host='0.0.0.0', port=5050, debug=True)
