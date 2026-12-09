import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || "Unexpected playback or interface error."
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, message: "" });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            backgroundColor: "#121212",
            color: "#FFFFFF",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            textAlign: "center",
            fontFamily: "system-ui, -apple-system, sans-serif"
          }}
        >
          <div
            style={{
              maxWidth: "420px",
              backgroundColor: "#181818",
              border: "1px solid #282828",
              borderRadius: "16px",
              padding: "28px 24px"
            }}
          >
            <h2 style={{ margin: "0 0 10px", fontSize: "20px" }}>
              Spotify by Wesley
            </h2>
            <p style={{ margin: "0 0 18px", color: "#B3B3B3", fontSize: "14px", lineHeight: 1.5 }}>
              Something interrupted the player view ({this.state.message}).
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              style={{
                backgroundColor: "#1DB954",
                color: "#000000",
                border: "none",
                borderRadius: "999px",
                padding: "10px 22px",
                fontWeight: 700,
                fontSize: "14px",
                cursor: "pointer"
              }}
            >
              Reload Player
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
