import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

class ErrorBoundary extends React.Component{
  constructor(p){super(p);this.state={err:null};}
  static getDerivedStateFromError(err){return{err};}
  render(){if(this.state.err){return React.createElement("div",{style:{padding:24,color:"#fff",background:"#121212",minHeight:"100vh",fontFamily:"sans-serif"}},React.createElement("h2",null,"App recovery"),React.createElement("p",{style:{color:"#b3b3b3"}},String(this.state.err.message||this.state.err)),React.createElement("button",{onClick:()=>this.setState({err:null}),style:{marginTop:12,padding:"8px 16px",background:"#1ed760",color:"#000",border:"none",borderRadius:999,fontWeight:700}},"Reload view"));}return this.props.children;}
}

ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(ErrorBoundary,null,React.createElement(App)));
