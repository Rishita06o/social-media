import React, { use, useEffect, useState } from 'react'

const UseEffect = () => {
    const [count, setCount] = useState(0)
    const [total, setTotal] = useState(0)
    
    // variation:1
    //It is run on every render
    // useEffect(() =>{
    //     alert("I will run each render")
    // })

    // variation:2
    //It is run on first render
    // useEffect(() => {
    //     alert("I will run on first render")
    // },[])

    // variation:3
    // useEffect(() => {
    //     alert("I will run on every time when count is updated")
    // },[count])

    // variation:4
    //multiple dependancy
    // useEffect(() => {
    //      alert("I will run on every time when count/total is updated")
    // }, [count,total])

    // variation:5
    // is bar let's add cleanup function
    useEffect(() => {
        alert("count is updated")

        return() => {
            alert("count is unmounted from UI")
        }
    },[count])


    const handleClick = () => {
        setCount(count+1)
    }
    const handleClickTotal = () => {
        setTotal(total+1)
    }

  return (
    <div className='bg-blue-100 h-screen flex justify-center items-center'>
        <div className='w-[200px] h-[300px] bg-white text-black font-semibold text-md rounded-lg text-center pt-[50px]'>
        Count is : {count}
        <br />
        <button className='border border-white bg-blue-400 text-black px-4 py-1 mt-[15px] mb-[20px] rounded-lg font-bold transition duration-300 
                     hover:bg-blue-500 
                     hover:text-black
                     hover:scale-105'
        onClick={handleClick}
        >Click Me</button>

        <br />
        Total is : {total}
        <br />
        <button className='border border-white bg-blue-400 text-black px-4 py-1 mt-[15px] rounded-lg font-bold transition duration-300 
                     hover:bg-blue-500 
                     hover:text-black
                     hover:scale-105'
        onClick={handleClickTotal}
        >Click Me</button>
        
        </div>

    </div>
  )
}

export default UseEffect