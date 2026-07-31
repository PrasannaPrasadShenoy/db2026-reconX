import React, {
  useState
} from "react";

import {
  useNavigate
} from "react-router-dom";

import {
  useAuth
} from "@context/AuthContext.jsx";

import {
  api
} from "@services/apiService.js";


export default function Login() {


  const navigate = useNavigate();


  const {
    login
  } = useAuth();



  const [email,setEmail] =
    useState("");

  const [password,setPassword] =
    useState("");


  const [error,setError] =
    useState(null);


  const [loading,setLoading] =
    useState(false);




  async function submit(e) {

    e.preventDefault();


    setError(null);

    setLoading(true);



    try {


      const response =
        await api.login(
          email,
          password
        );



      login(
        response.token,
        response.role || "USER"
      );



      navigate("/");



    } catch(err) {


      setError(
        err.message ||
        "Login failed"
      );


    } finally {


      setLoading(false);


    }

  }




  return (

    <div className="login-page">


      <form
        className="login-form"
        onSubmit={submit}
      >


        <h1>
          ReconX Login
        </h1>



        {error && (

          <div className="error">

            {error}

          </div>

        )}




        <label>

          Email

          <input

            type="email"

            value={email}

            onChange={
              e =>
                setEmail(
                  e.target.value
                )
            }

            required

          />

        </label>




        <label>

          Password

          <input

            type="password"

            value={password}

            onChange={
              e =>
                setPassword(
                  e.target.value
                )
            }

            required

          />

        </label>




        <button
          type="submit"
          disabled={loading}
        >

          {loading
            ? "Signing in..."
            : "Login"
          }

        </button>



      </form>


    </div>

  );

}