import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// React Router leaves the scroll position alone when the route changes. This starts each new
// page at the top, and makes links such as "/#features" scroll to that section.
export default function ScrollManager() {
  const { key, hash } = useLocation();
  const navigationType = useNavigationType();
  const isFirstPage = useRef(true);

  useEffect(() => {
    const section = hash && document.getElementById(hash.slice(1));
    const openedOnSection = isFirstPage.current && section;
    isFirstPage.current = false;

    // Back, Forward and reload are all "POP". The browser restores the old position itself,
    // but it can't find a section when the site is first opened, because React hasn't drawn it.
    if (navigationType === "POP" && !openedOnSection) return;

    if (section) {
      section.scrollIntoView();
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [key, hash, navigationType]);

  return null;
}
