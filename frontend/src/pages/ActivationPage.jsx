import axios from "axios";
import React, { useEffect } from "react";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { server } from "../server";

const ActivationPage = () => {
  const { activation_token } = useParams();
  const [error, setError] = useState(false);
  const [message, setMessage] = useState("Activating your account...");

  useEffect(() => {
    if (!activation_token) {
      setError(true);
      setMessage("Activation link is invalid or incomplete.");
      return;
    }

    const sendRequest = async () => {
      await axios
        .post(`${server}/user/activation`, {
          activation_token,
        })
        .then((res) => {
          setError(false);
          setMessage("Your account has been created successfully!");
        })
        .catch((err) => {
          setError(true);
          setMessage(
            err?.response?.data?.message ||
              "Your token is expired or invalid. Please sign up again."
          );
        });
    };
    sendRequest();
  }, [activation_token]);

  return (
    <div
      style={{
        width: "100%",
        height: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <p style={{ color: error ? "crimson" : "inherit" }}>{message}</p>
    </div>
  );
};

export default ActivationPage;
