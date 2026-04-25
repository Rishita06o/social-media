import React, { useEffect, useState } from 'react'

const MultipleEffectComponent = () => {
  const [count, setCount] = useState(0)
  const [second, setSecond] = useState(0)

  // Effect 1 → runs when count changes
  useEffect(() => {
    console.log("Count Changed:", count)
  }, [count])

  // Effect 2 → interval (runs once)
  useEffect(() => {
    
    const intervalId = setInterval(() => {
        console.log("setInterval Started")
      setSecond(prevSecond => prevSecond + 1)
    }, 1000)

    return () => {
        console.log("stop time")
      clearInterval(intervalId)
    }
  }, []);
//it will run on first render

  return (
    <div>
      <p className='font-bold text-lg'>Count: {count}</p>
      <button
      className='bg-blue-400 px-4 py-1 rounded '
      onClick={() => setCount(count + 1)}>
        Increment
      </button>

      <p className='mt-[15px] font-bold text-lg'>Seconds: {second}</p>
    </div>
  )
}

export default MultipleEffectComponent