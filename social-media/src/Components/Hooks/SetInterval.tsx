import React, { useState,useEffect } from 'react'

const SetInterval = () => {
    const [second, setSecond] = useState(0)
     
    useEffect(() => {
        const intervalId = setInterval(() => {
            console.log("setInterval Executed");
            setSecond(prevSecond => prevSecond+1)
        },1000)

    return () => {
        clearInterval(intervalId)
        console.log("Time to stop")
    }
    },[])

  return (
    <div>
       Second: {second}
    </div>
  )
}

export default SetInterval