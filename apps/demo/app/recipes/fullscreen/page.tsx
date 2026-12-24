import { PageSetReader } from "#components/page-set-reader";
import { SourceCodePanel } from "#components/source-code-panel";

import { FullscreenComicViewer } from "./_components/fullscreen-comic-viewer";

import styles from "./page.module.css";

const sourceCode = `import * as ComicViewer from "@publira/comic-viewer";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";

const subscribeToFullscreenChange = (onFullscreenChange) => {
  document.addEventListener("fullscreenchange", onFullscreenChange);

  return () => {
    document.removeEventListener("fullscreenchange", onFullscreenChange);
  };
};

// Whether the API exists never changes, so there is nothing to listen to.
const subscribeToNothing = () => () => undefined;

// Safari on iPhone leaves the property undefined.
const isFullscreenEnabled = () => Boolean(document.fullscreenEnabled);

// Rendering happens on the server, where there is no Fullscreen API to ask.
const getServerSnapshot = () => false;
const getServerSupport = () => null;

const useFullscreen = (targetRef) => {
  // Reading the state back from the document, rather than from the return of
  // the request, keeps the control in step however fullscreen was left.
  const isFullscreen = useSyncExternalStore(
    subscribeToFullscreenChange,
    () =>
      targetRef.current !== null &&
      document.fullscreenElement === targetRef.current,
    getServerSnapshot
  );
  const isSupported = useSyncExternalStore(
    subscribeToNothing,
    isFullscreenEnabled,
    getServerSupport
  );
  const [refusedAction, setRefusedAction] = useState(null);

  const toggleFullscreen = useCallback(async () => {
    const target = targetRef.current;

    if (target === null) {
      return;
    }

    const wasFullscreen = document.fullscreenElement === target;

    // Taking the message down first lets a second refusal be announced again.
    setRefusedAction(null);

    try {
      await (wasFullscreen
        ? document.exitFullscreen()
        : target.requestFullscreen());
    } catch {
      setRefusedAction(wasFullscreen ? "exit" : "enter");
    }
  }, [targetRef]);

  // A refusal is out of date once the document made the change after all, such
  // as when Escape left fullscreen.
  const failedAction =
    refusedAction === (isFullscreen ? "exit" : "enter") ? refusedAction : null;

  return { failedAction, isFullscreen, isSupported, toggleFullscreen };
};

const failureMessages = {
  enter: "Full screen could not be opened. Please try again.",
  exit: "Full screen could not be closed. Try again or press Esc.",
};

const getButtonLabel = (isFullscreen, isSupported) => {
  if (isSupported === false) {
    return "Full screen unavailable";
  }

  return isFullscreen ? "Exit full screen" : "Enter full screen";
};

export const Reader = ({ pages }) => {
  const containerRef = useRef(null);
  const { failedAction, isFullscreen, isSupported, toggleFullscreen } =
    useFullscreen(containerRef);

  // The container is the element handed to the screen, so the control goes
  // inside it and stays reachable once the reader fills the display.
  return (
    <div className="reader" ref={containerRef}>
      <ComicViewer.Root pages={pages}>
        <ComicViewer.Viewport />
        <ComicViewer.Toolbar />
        <ComicViewer.PageNavigation />
      </ComicViewer.Root>
      <button
        disabled={!isSupported}
        onClick={toggleFullscreen}
        type="button"
      >
        {getButtonLabel(isFullscreen, isSupported)}
      </button>
      {failedAction !== null && (
        <p className="fullscreen-failure" role="alert">
          {failureMessages[failedAction]}
        </p>
      )}
    </div>
  );
};`;

const FullscreenPage = () => (
  <main className={styles.main}>
    <div className={styles.container}>
      <PageSetReader list="readable" reader={FullscreenComicViewer} />
      <section className={styles.description}>
        <h2>Fullscreen reading</h2>
        <p>
          The viewer leaves the browser&apos;s Fullscreen API to the host
          application, because which element should fill the screen and what the
          control looks like are decisions only the surrounding page can make.
          This demo passes its own reader container to{" "}
          <code>requestFullscreen()</code> instead of the whole document, so the
          reader and its toggle are the only things left on screen.
        </p>
        <p>
          The button reads its label back from the <code>fullscreenchange</code>{" "}
          event rather than from the call it made, which keeps it in step when a
          reader leaves fullscreen through <kbd>Esc</kbd> or the browser&apos;s
          own control. Nothing has to be told about the new size: the viewer
          measures its container with a <code>ResizeObserver</code>, so the page
          fit and the switch between the single- and double-page layouts follow
          the container into fullscreen and back out on their own.
        </p>
        <p>
          A browser can refuse the change, in which case the promise of the call
          rejects. The demo then says so in an alert inside the container, where
          it is also visible in fullscreen, and the button stays available for
          another try. Where the document may not use fullscreen at all, the
          button is disabled and says that it is unavailable.
        </p>
      </section>
      <SourceCodePanel code={sourceCode} />
    </div>
  </main>
);

export default FullscreenPage;
