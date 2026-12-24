import { Link as RouterLink, NavLink as RouterNavLink } from "react-router-dom";

// Pages change with a short fade. An element marked data-morph="name" inside a pressed link
// travels to the element with that name on the next page.
const morph = (event) => {
  const from = event.currentTarget.closest("[data-morph-group]") ?? event.currentTarget;
  for (const el of from.querySelectorAll("[data-morph]")) el.style.viewTransitionName = el.dataset.morph;
};

const withMorph = (onClick) => (event) => {
  onClick?.(event);
  if (!event.defaultPrevented) morph(event);
};

export const Link = ({ onClick, ...props }) => <RouterLink viewTransition onClick={withMorph(onClick)} {...props} />;
export const NavLink = (props) => <RouterNavLink viewTransition {...props} />;
