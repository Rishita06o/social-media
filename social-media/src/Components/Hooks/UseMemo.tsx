import React, { useMemo, useState } from "react";

function expensive(num: number): number {
  for (let i = 0; i <= 1000000000; i += 1) {
    /* deliberate empty loop for demo */
  }
  return num * 2;
}

const UseMemoDemo = () => {
  const [count, setCount] = useState(0);
  const [input, setInput] = useState(0);

  const doubleValue = useMemo(() => expensive(input), [input]);

  return (
    <div className="mt-[20px] flex flex-col items-center justify-center">
      <div>
        <button
          type="button"
          className="rounded-md bg-blue-400 px-3 py-1 font-bold"
          onClick={() => {
            setCount((c) => c + 1);
          }}
        >
          Increment
        </button>

        <div className="mt-[30px]">
          <p>Count: {count}</p>
        </div>

        <div>
          <p>Double: {doubleValue}</p>
        </div>

        <input
          type="number"
          placeholder="Enter Number"
          className="border border-black"
          value={input}
          onChange={(e) => setInput(Number(e.target.value) || 0)}
        />
      </div>
    </div>
  );
};

export default UseMemoDemo;
