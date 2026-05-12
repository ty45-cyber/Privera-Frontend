export default function TxLink({ hash }) {
  if (!hash) return null;
  const url = `https://explorer.helium.fhenix.zone/tx/${hash}`;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer"
      style={{ color: "var(--acid)", fontSize: 11 }}>
      {hash.slice(0, 10)}…{hash.slice(-6)} ↗
    </a>
  );
}