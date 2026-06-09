import React from 'react';

interface DockerTableProps {
  headers: string[];
  rows: React.ReactNode[][];
  actions?: ((row: React.ReactNode[], index: number) => React.ReactNode)[];
}

const DockerTable: React.FC<DockerTableProps> = ({ headers, rows, actions }) => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-whale-800/50">
            {headers.map((h, i) => (
              <th
                key={i}
                className="text-left py-2.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500"
              >
                {h}
              </th>
            ))}
            {actions && (
              <th className="text-left py-2.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                Ações
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td
                colSpan={headers.length + (actions ? 1 : 0)}
                className="text-center py-8 text-slate-500 text-sm"
              >
                Nenhum resultado
              </td>
            </tr>
          )}
          {rows.map((row, i) => (
            <tr
              key={i}
              className="border-b border-whale-800/30 hover:bg-whale-800/30 transition-colors duration-150"
            >
              {row.map((cell, j) => (
                <td key={j} className="py-2.5 px-3 text-slate-300 whitespace-nowrap">
                  {cell}
                </td>
              ))}
              {actions && (
                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-1">
                    {actions.map((act, ai) => (
                      <React.Fragment key={ai}>{act(row, i)}</React.Fragment>
                    ))}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default DockerTable;
