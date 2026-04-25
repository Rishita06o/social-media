import React, {useState} from 'react'

const Counter = () => {
    const [count, setCount] = useState(0)
    const [rCount, setRCount] = useState(0)
  return (
    <div className='bg-blue-100 h-screen flex justify-center items-center'>
        <div className='w-[300px] h-[300px] bg-white text-black font-semibold text-md rounded-lg text-center pt-[50px]'>
            <p className='text-2xl'>Increment: {count} </p>
            <button className='border border-white bg-blue-400 text-black px-4 py-1 mt-[15px] rounded-lg font-bold transition duration-300 
                     hover:bg-blue-500 
                     hover:text-black
                     hover:scale-105' 
                     onClick={() => setCount(count+1)}
                     >Click</button>

            <p className='text-2xl mt-[30px]'>Decrement: {rCount} </p>
            <button className='border border-white bg-blue-400 text-black px-4 py-1 mt-[15px] rounded-lg font-bold transition duration-300 
                     hover:bg-blue-500 
                     hover:text-black
                     hover:scale-105'
                     onClick={() => setRCount(rCount-1)}
                     >Click</button>
        </div>
    </div>
  )
}

export default Counter