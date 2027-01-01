/** A spindle cut open along its length, with the places a routine names. */
export function Cutaway() {
  const pair = (x: number, r: number) => [x, x + 26].map((cx) => <g key={cx}><rect x={cx - 11} y={92} width="22" height="46" fill="#8fa0a9" /><rect x={cx - 11} y={222} width="22" height="46" fill="#8fa0a9" /><circle cx={cx} cy={115} r={r} fill="#fbfcfc" stroke="#1b2329" strokeWidth="2" /><circle cx={cx} cy={245} r={r} fill="#fbfcfc" stroke="#1b2329" strokeWidth="2" /></g>);
  return (
    <svg viewBox="0 0 720 360" role="img" aria-label="A spindle cut open. The tool is on the left, the front bearing pair just behind it, the motor in the middle and the rear pair on the right. A sensor stands on the housing over the front pair, and a second spot is marked over the rear pair.">
      <path d="M150 62h470v64H150zM150 234h470v64H150z" fill="#c3cbcf" stroke="#1b2329" strokeWidth="2" />
      <path d="M150 62h470v30H150zM150 268h470v30H150z" fill="#d3dadd" />
      <rect x="285" y="92" width="200" height="42" fill="#9c5c22" /><rect x="285" y="226" width="200" height="42" fill="#9c5c22" />
      <path d="M120 138h530v84H120z" fill="#eef1f2" stroke="#1b2329" strokeWidth="2" /><path d="M120 146l60 14v40l-60 14z" fill="#8fa0a9" stroke="#1b2329" strokeWidth="2" /><path d="M20 168h62v24H20z" fill="#e6c25c" stroke="#1b2329" strokeWidth="2" /><path d="M82 150h40v60H82z" fill="#d3dadd" stroke="#1b2329" strokeWidth="2" /><path d="M180 172h440v16H180z" fill="#c3cbcf" />
      {pair(206, 13)}{pair(548, 12)}
      <path d="M150 62h470M150 298h470" stroke="#1b2329" strokeWidth="2" />
      <g><rect x="202" y="44" width="34" height="18" fill="#1b2329" /><rect x="207" y="14" width="24" height="30" fill="#1f4a73" stroke="#1b2329" strokeWidth="2" /><path d="M219 14c0-14 70-10 100-6" fill="none" stroke="#1b2329" strokeWidth="3" /></g>
      <g stroke="#1b2329" strokeWidth="2" fill="none"><rect x="545" y="44" width="34" height="18" strokeDasharray="4 3" /></g>
      <g fontSize="25" fill="#1b2329" fontWeight="700"><text x="246" y="48">Step 1</text><text x="534" y="54" textAnchor="end">Step 2</text><text x="20" y="154">Tool</text><g textAnchor="middle"><text x="219" y="334">Front bearing</text><text x="385" y="334">Motor</text><text x="561" y="334">Rear bearing</text></g></g>
    </svg>
  );
}
