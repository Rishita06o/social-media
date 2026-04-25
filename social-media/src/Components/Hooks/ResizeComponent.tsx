import React,{useState, useEffect} from 'react'

const ResizeComponent = () => {
    const[windowWidth, setWindowWidth] = useState(window.innerWidth)
  
    useEffect(() => {
        const handleResize = () => setWindowWidth(window.innerWidth)
            console.log("Event listener added")
            
        
        window.addEventListener("resize", handleResize)
            


        return() => {
            console.log("Event listener Remove")
            window.removeEventListener("resize",handleResize)
            console.log("Event listener Remove1234")

        }
    },[]);

    return (
    <div className='font-extrabold text-center mt-[100px] text-10xl'>
       <p> Window Width:{windowWidth}px </p>
    </div>
  )
}

export default ResizeComponent