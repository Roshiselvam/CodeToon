import React from "react";
import ValueView from "./ValueView.jsx";

// A stack drawn as a glass bottle: items go in and come out at the top
export default function StackBottle({ name, node, op, popped, stepKey }) {
  const items = node.items || [];
  const hidden = Math.max(node.n - items.length, 0);
  const lastIndex = items.length - 1;

  return (
    <div className={`cs-bottle-wrap${op === "create" ? " is-building" : ""}`}>
      <div className="cs-bottle-plate">{name} · stack</div>

      <div className="cs-bottle-area">
        {op === "pop" && popped && (
          <div className="cs-pop-out" key={`out-${stepKey}`}>
            <div className="cs-block">
              <ValueView node={popped} />
            </div>
          </div>
        )}

        <div className="cs-bottle">
          <div className="cs-bottle-neck"></div>

          <div className="cs-bottle-body">
            {items.map((item, index) => {
              const isTop = index === lastIndex && hidden === 0;
              const isPushed = op === "push" && isTop;

              return (
                <div
                  className={`cs-block${isTop ? " is-top" : ""}${
                    isPushed ? " is-pushed" : ""
                  }`}
                  key={isPushed ? `${index}-${stepKey}` : index}
                >
                  <ValueView node={item} />
                </div>
              );
            })}

            {hidden > 0 && <div className="cs-more-blocks">+{hidden} more</div>}
            {node.n === 0 && <span className="cs-bottle-empty">empty</span>}
          </div>
        </div>
      </div>

      <small className="cs-bottle-count">
        {node.n} {node.n === 1 ? "item" : "items"}
      </small>
    </div>
  );
}