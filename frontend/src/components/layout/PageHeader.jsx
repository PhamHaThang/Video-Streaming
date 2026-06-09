export default function PageHeader({ overline, title, description, action }) {
  return (
    <div className="flex items-end justify-between mb-8 gap-6">
      <div>
        {overline && (
          <div
            className="text-stone mb-2"
            style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.08em' }}
          >
            {overline}
          </div>
        )}
        <h1 style={{ fontSize: 28, fontWeight: 500, letterSpacing: '-0.6px' }}>{title}</h1>
        {description && (
          <p className="text-stone mt-2 max-w-xl" style={{ fontSize: 14, lineHeight: 1.6 }}>
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
