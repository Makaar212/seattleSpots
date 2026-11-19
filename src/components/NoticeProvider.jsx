import { useCallback, useMemo, useRef, useState } from "react";
import { NoticeContext } from "../notice/NoticeContext";

export const NOTICE_DURATION_MS = 5000;

const NoticeProvider = ({ children }) => {
  const [notices, setNotices] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => {
    setNotices((current) => current.filter((notice) => notice.id !== id));
  }, []);

  const showNotice = useCallback(
    (message, type = "success") => {
      nextId.current += 1;
      const id = nextId.current;
      setNotices((current) => [...current, { id, message, type }]);
      setTimeout(() => dismiss(id), NOTICE_DURATION_MS);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ showNotice }), [showNotice]);

  return (
    <NoticeContext.Provider value={value}>
      {children}
      <div className="notices">
        {notices.map((notice) => (
          <div
            key={notice.id}
            className={`notice ${notice.type}`}
            role={notice.type === "error" ? "alert" : "status"}
          >
            <span>{notice.message}</span>
            <button
              className="noticeDismiss"
              aria-label="Dismiss"
              onClick={() => dismiss(notice.id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </NoticeContext.Provider>
  );
};

export default NoticeProvider;
