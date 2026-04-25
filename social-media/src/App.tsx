// import React from "react"
// import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
// import Home from './Components/Social/Home';
// import Profile from './Components/Social/Navbar';
// import Navbar from './Components/Social/Profile';
// import SignUp2 from "./Components/Social/SignUp2";
// import Login from "./Components/Social/Login"
// import Landing1 from "./Components/Social/Landing1";

// // import { BrowserRouter, Routes, Route } from "react-router-dom";

// // import Login from "./Components/Social/Login"
// // import Landing1 from "./Components/Social/Landing1";
// // import SignUp2 from "./Components/Social/SignUp2";
// // import Home1 from "./Components/Social/Home1";
// // import Profile1 from "./Components/Social/Profile1";
// // import ForgotPassword1 from "./Components/Social/ForgotPassword1";


// // hooks:-
// // import Counter from "./Components/Hooks/UseState";
// // import UseEffect from "./Components/Hooks/UseEffect";
// // import ResizeComponent from "./Components/Hooks/ResizeComponent";
// // import MultipleEffectComponent from "./Components/Hooks/MultipleEffectComponent";
// // import UseMemo from "./Components/Hooks/UseMemo";

// const App = () => {
//   return (
//     <>
//      {/* <BrowserRouter>
//          <Routes>
//             <Route path="/"  element={<Landing1 />} />
//             <Route path="/login"  element={<Login />} />
//             <Route path="/signUp"  element={<SignUp2 />} />
//             <Route path="/home"   element={<Home1 />} />
//             <Route path="/profile"   element={<Profile1 />} />
//             <Route path="/forgot" element={<ForgotPassword1 />} />
            

           
//           </Routes>
//        </BrowserRouter> */}


//        <Router>
//       <Navbar />
//       <Routes>
//             <Route path="/"  element={<Landing1 />} />

//         <Route path="/home" element={<Home />} />
//         <Route path="/profile" element={<Profile />} />
//         <Route path="/signUp"  element={<SignUp2 />} />
//         <Route path="/login"  element={<Login />} />
//         <Route path="/navbar"  element={<Navbar />} />

            


//       </Routes>
//     </Router>


//        {/* <Counter /> */}
//        {/* <UseEffect/> */}
//        {/* <SetInterval/> */}
//        {/* <MultipleEffectComponent/> */}
//        {/* <UseMemo/> */}

//     </>
//   )
// } 

// export default App;




import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';

// SAHI PATHS (Folders ke hisaab se)
import Home from './Components/Social/Home'; 
import Profile from './Components/Social/Profile';
import Navbar from './Components/Social/Navbar';
import Landing1 from './Components/Social/Landing1';
import Login from './Components/Social/Login';
import SignUp2 from "./Components/Social/SignUp2";
import Settings from './Components/Social/Settings';
import FriendsConnect from './Components/Social/FriendsConnect';
import ForgotPassword1 from './Components/Social/ForgotPassword1';
import { getLoggedUser } from './utils/userProfile';
import type { RegistryUser } from './types';

function AppRoutes() {
  const location = useLocation();
  const [user, setUser] = useState<RegistryUser | null>(() =>
    getLoggedUser(),
  );

  useEffect(() => {
    setUser(getLoggedUser());
  }, [location.pathname]);

  return (
    <>
      {user && <Navbar />}

      <Routes>
        <Route path="/" element={<Landing1 />} />

        <Route
          path="/login"
          element={!user ? <Login /> : <Navigate to="/home" />}
        />

        <Route
          path="/signup"
          element={!user ? <SignUp2 /> : <Navigate to="/home" />}
        />

        <Route
          path="/forgot"
          element={!user ? <ForgotPassword1 /> : <Navigate to="/home" />}
        />

        <Route
          path="/home"
          element={user ? <Home /> : <Navigate to="/login" />}
        />

        <Route
          path="/profile"
          element={user ? <Profile /> : <Navigate to="/login" />}
        />

        <Route
          path="/settings"
          element={user ? <Settings /> : <Navigate to="/login" />}
        />

        <Route
          path="/connect"
          element={user ? <FriendsConnect /> : <Navigate to="/login" />}
        />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}

export default App;