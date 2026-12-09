import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || "Something went wrong rendering the player."
    };
  }

  componentDidCatch(error, info) {
    if (typeof this.props.onError === "function") {
      this.props.onError(error, info);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            background: "#121212",
            color: "#FFFFFF",
            display: "grid",
            placeItems: "center",
            padding: "24px",
            textAlign: "center"
          }}
        >
          <div>
            <h2 style={{ margin: "0 0 8px" }}>Player recovery</h2>
            <p style={{ color: "#B3B3B3", margin: "0 0 16px" }}>{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: "" })}
              style={{
                background: "#1DB954",
                color: "#000000",
                border: "none",
                borderRadius: "999px",
                padding: "10px 18px",
                fontWeight: 700,
                cursor: "pointer"
              }}
            >
              Reload View
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
