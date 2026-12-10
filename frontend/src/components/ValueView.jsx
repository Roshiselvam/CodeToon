import React from "react";

// Draws one recorded value: a plain value, a list as numbered cells, or a dict as rows
export default function ValueView({ node }) {
  if (node.items) {
    return (
      <div className="viz-list">
        {node.items.map((item, index) => (
          <div className="viz-cell" key={index}>
            <div className="viz-cell-value">
              <ValueView node={item} />
            </div>
            <span className="viz-cell-index">{index}</span>
          </div>
        ))}
        {node.n > node.items.length && (
          <div className="viz-more">+{node.n - node.items.length} more</div>
        )}
        {node.n === 0 && <span className="viz-empty">empty</span>}
      </div>
    );
  }

  if (node.pairs) {
    return (
      <div className="viz-dict">
        {node.pairs.map(([key, value], index) => (
          <div className="viz-dict-row" key={index}>
            <span className="viz-dict-key">
              <ValueView node={key} />
            </span>
            <span className="viz-arrow">→</span>
            <span className="viz-dict-val">
              <ValueView node={value} />
            </span>
          </div>
        ))}
        {node.n > node.pairs.length && (
          <div className="viz-more">+{node.n - node.pairs.length} more</div>
        )}
        {node.n === 0 && <span className="viz-empty">empty</span>}
      </div>
    );
  }

  return <span className="viz-scalar">{node.r}</span>;
}