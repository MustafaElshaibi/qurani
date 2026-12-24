import { Component } from "react";
import { useT } from "../../i18n/useT";
import { Button } from "./Button";
import { Message } from "./Message";

const Fallback = () => {
  const { t } = useT();
  return <Message title={t("crashed")} action={<Button onClick={() => location.reload()}>{t("reload")}</Button>} />;
};

// Keeps the menu and the player alive when one page fails.
export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidUpdate(prev) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }
  render() {
    return this.state.failed ? <Fallback /> : this.props.children;
  }
}
