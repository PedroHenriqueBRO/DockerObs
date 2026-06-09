import React from 'react';
import './DockerTable.css';

interface DockerTableProps {
  headers: string[];
  rows: React.ReactNode[][];
  actions?: ((row: React.ReactNode[], index: number) => React.ReactNode)[];
}

const DockerTable: React.FC<DockerTableProps> = ({ headers, rows, actions }) => {
  return (
    <table className="docker-table">
      <thead>
        <tr>
          {headers.map((h, i) => (
            <th key={i}>{h}</th>
          ))}
          {actions && <th>Ações</th>}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 && (
          <tr>
            <td colSpan={headers.length + (actions ? 1 : 0)} className="empty-state">
              Nenhum resultado
            </td>
          </tr>
        )}
        {rows.map((row, i) => (
          <tr key={i}>
            {row.map((cell, j) => (
              <td key={j}>{cell}</td>
            ))}
            {actions && (
              <td className="actions-cell">
                {actions.map((act, ai) => (
                  <React.Fragment key={ai}>{act(row, i)}</React.Fragment>
                ))}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default DockerTable;
