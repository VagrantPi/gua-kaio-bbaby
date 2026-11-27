export function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="empty-state">
      <svg className="empty-paw" viewBox="0 0 64 64" width="72" height="72" aria-hidden="true">
        <g fill="var(--pink)">
          <ellipse cx="32" cy="42" rx="14" ry="11" />
          <ellipse cx="14" cy="28" rx="6" ry="8" />
          <ellipse cx="26" cy="16" rx="6" ry="8" />
          <ellipse cx="38" cy="16" rx="6" ry="8" />
          <ellipse cx="50" cy="28" rx="6" ry="8" />
        </g>
      </svg>
      <p className="empty-title">{title}</p>
      <p className="empty-hint">{hint}</p>
    </div>
  )
}
