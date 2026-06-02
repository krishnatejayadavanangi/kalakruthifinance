'use client';

const occasionColors = {
  'Wedding':         { bg: '#fdf6ec', accent: '#e8a020', text: '#b87a10' },
  'Haldi':           { bg: '#fffbea', accent: '#f0c040', text: '#a07800' },
  'Engagement':      { bg: '#fdf0fb', accent: '#c060c0', text: '#903090' },
  'Reception':       { bg: '#eef6ff', accent: '#4090e0', text: '#1a60b0' },
  'Birthday':        { bg: '#f0fdf4', accent: '#30b060', text: '#1a7040' },
  'Pre-Wedding':     { bg: '#fff0f3', accent: '#e05070', text: '#b02040' },
  'Other Functions': { bg: '#f5f5f5', accent: '#888',    text: '#555'    },
};

const avatarColors = [
  '#e8a020','#4090e0','#30b060','#c060c0','#e05070','#20a0a0','#8060d0'
];

function getInitials(name) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function getAvatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return avatarColors[Math.abs(hash) % avatarColors.length];
}

function formatHours(hrs) {
  const h = Math.floor(hrs);
  const m = Math.round((hrs - h) * 60);
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}hr`;
  return `${h}hr ${m}min`;
}

export default function EventCard({ event, onEdit, onDelete }) {
  const scheme    = occasionColors[event.occasionType] || occasionColors['Other Functions'];
  const avatarBg  = getAvatarColor(event.clientName);
  const albumType = event.albumType || 'Photo Sheet';

  const showSheets = albumType === 'Photo Sheet' || albumType === 'Both';
  const showVideo  = albumType === 'Video Sheet'  || albumType === 'Both';

  return (
    <div
      style={{
        backgroundColor: '#fff', borderRadius: '16px',
        border: '1px solid #ececec', overflow: 'hidden',
        boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        transition: 'box-shadow 0.2s, transform 0.2s',
        fontFamily: 'Georgia, serif',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.12)';
        e.currentTarget.style.transform = 'translateY(-3px)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      {/* Coloured top stripe */}
      <div style={{ height: '5px', backgroundColor: scheme.accent }} />

      <div style={{ padding: '20px' }}>

        {/* Client row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '46px', height: '46px', borderRadius: '50%',
              backgroundColor: avatarBg,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontSize: '16px', fontWeight: '700',
              letterSpacing: '1px', flexShrink: 0,
            }}>{getInitials(event.clientName)}</div>
            <div>
              <div style={{ fontSize: '15px', fontWeight: '700', color: '#1a1a1a' }}>
                {event.clientName}
              </div>
              <div style={{ fontSize: '12px', color: '#aaa', marginTop: '2px' }}>
                📞 {event.mobileNumber}
              </div>
            </div>
          </div>

          <span style={{
            padding: '4px 12px', borderRadius: '20px',
            backgroundColor: scheme.bg, color: scheme.text,
            fontSize: '11px', fontWeight: '600', letterSpacing: '0.5px',
            border: `1px solid ${scheme.accent}33`, whiteSpace: 'nowrap',
          }}>{event.occasionType}</span>
        </div>

        {/* Detail row — dynamic based on albumType */}
        <div style={{
          display: 'flex', gap: '10px',
          backgroundColor: '#fafafa', borderRadius: '10px',
          padding: '12px 14px', marginBottom: '16px',
        }}>
          {/* Album Type badge — always shown */}
          <div style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ fontSize: '11px', color: '#bbb', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '4px' }}>
              Type
            </div>
            <div style={{ fontSize: '13px', fontWeight: '600', color: '#333' }}>
              {albumType}
            </div>
          </div>

          {showSheets && (
            <>
              <div style={{ width: '1px', backgroundColor: '#ececec' }} />
              <div style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: '#bbb', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Sheets
                </div>
                <div style={{ fontSize: '14px', fontWeight: '600', color: '#333' }}>
                  {event.albumSheets ?? 0}
                </div>
              </div>
            </>
          )}

          {showVideo && (
            <>
              <div style={{ width: '1px', backgroundColor: '#ececec' }} />
              <div style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: '#bbb', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Video
                </div>
                <div style={{ fontSize: '14px', fontWeight: '600', color: '#333' }}>
                  {event.videoCoverageHours
                    ? formatHours(Number(event.videoCoverageHours))
                    : '—'}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => onEdit(event)}
            style={{
              flex: 1, padding: '9px', backgroundColor: '#f5f5f5', color: '#333',
              border: '1px solid #e8e8e8', borderRadius: '8px',
              fontSize: '13px', cursor: 'pointer',
              fontFamily: 'Georgia, serif', fontWeight: '600', transition: 'all 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#1a1a1a'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#f5f5f5'; e.currentTarget.style.color = '#333'; }}
          >✏️ Edit</button>
          <button
            onClick={() => onDelete(event._id)}
            style={{
              flex: 1, padding: '9px', backgroundColor: '#fff5f5', color: '#c0392b',
              border: '1px solid #fcc', borderRadius: '8px',
              fontSize: '13px', cursor: 'pointer',
              fontFamily: 'Georgia, serif', fontWeight: '600', transition: 'all 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#c0392b'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fff5f5'; e.currentTarget.style.color = '#c0392b'; }}
          >🗑️ Delete</button>
        </div>

      </div>
    </div>
  );
}