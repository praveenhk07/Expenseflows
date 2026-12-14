export function Page({ eyebrow, title, action, children }) {
  return <><header className="page-header"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1></div>{action}</header>{children}</>;
}

export function Notice({ message, error }) {
  return message ? <div className={`notice ${error ? 'notice-error' : ''}`}>{message}</div> : null;
}

export function Empty({ children = 'Nothing here yet.' }) {
  return <div className="empty-state">{children}</div>;
}
