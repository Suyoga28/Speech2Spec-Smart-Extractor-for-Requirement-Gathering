// src/App.jsx
import { useState } from "react";
import "./styles/global.css";

import LandingPage  from "./pages/LandingPage";
import AboutPage    from "./pages/AboutPage";
import UploadPage   from "./pages/UploadPage";
import InsightsPage from "./pages/InsightsPage";
import LoginPage    from "./pages/LoginPage";
import SignupPage   from "./pages/SignupPage";
import TermsPage    from "./pages/TermsPage";
import DemoPage     from "./pages/DemoPage";

export default function App() {
  const [page, setPage]                   = useState("landing");
  const [user, setUser]                   = useState(null);
  const [redirectAfterLogin, setRedirect] = useState(null);
  const [uploadedFile, setUploadedFile]   = useState(null);

  // defaultDocumentId comes from the login response (most-recent document).
  // InsightsPage reads it on mount to pre-select and load that document.
  const [defaultDocumentId, setDefaultDocumentId] = useState(null);

  const requireAuth = (destination) => {
    if (user) setPage(destination);
    else { setRedirect(destination); setPage("login"); }
  };

  const handleLogin = (userData) => {
    setUser(userData);
    // Store the default doc id so InsightsPage can load it immediately
    setDefaultDocumentId(userData.defaultDocumentId || null);
    // Go to landing page after login
    setPage("landing");
    setRedirect(null);
  };

  const handleLogout = () => {
    setUser(null);
    setDefaultDocumentId(null);
    setUploadedFile(null);
    setPage("landing");
  };

  const renderPage = () => {
    switch (page) {
      case "landing":
        return <LandingPage  setPage={setPage} user={user} requireAuth={requireAuth} handleLogout={handleLogout} />;
      case "about":
        return <AboutPage    setPage={setPage} user={user} handleLogout={handleLogout} />;
      case "upload":
        return <UploadPage   setPage={setPage} user={user} handleLogout={handleLogout} requireAuth={requireAuth} setUploadedFile={setUploadedFile} />;
      case "insights":
        return (
          <InsightsPage
            setPage={setPage}
            user={user}
            handleLogout={handleLogout}
            uploadedFile={uploadedFile}
            setUploadedFile={setUploadedFile}
            defaultDocumentId={defaultDocumentId}
          />
        );
      case "summarized":
        return (
          <InsightsPage
            setPage={setPage}
            user={user}
            handleLogout={handleLogout}
            dark={true}
            uploadedFile={uploadedFile}
            setUploadedFile={setUploadedFile}
            defaultDocumentId={defaultDocumentId}
          />
        );
      case "login":
        return <LoginPage    setPage={setPage} onLogin={handleLogin} />;
      case "signup":
        return <SignupPage   setPage={setPage} onLogin={handleLogin} />;
      case "demo":
        return <DemoPage     setPage={setPage} user={user} handleLogout={handleLogout} />;
      case "terms":
        return <TermsPage    setPage={setPage} user={user} handleLogout={handleLogout} />;
      default:
        return <LandingPage  setPage={setPage} user={user} requireAuth={requireAuth} handleLogout={handleLogout} />;
    }
  };

  return <div key={page}>{renderPage()}</div>;
}