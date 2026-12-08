interface HighlightedDescriptionProps {
  description: string;
  requiredEvidence: string;
  optionalEvidence: string;
}

interface TextSegment {
  text: string;
  kind: 'plain' | 'required' | 'optional';
}

function splitEvidenceSegments(
  description: string,
  requiredEvidence: string,
  optionalEvidence: string
): TextSegment[] {
  const ranges: { start: number; end: number; kind: 'required' | 'optional' }[] = [];

  const reqIdx = requiredEvidence ? description.indexOf(requiredEvidence) : -1;
  if (reqIdx !== -1) {
    ranges.push({
      start: reqIdx,
      end: reqIdx + requiredEvidence.length,
      kind: 'required',
    });
  }

  const optIdx = optionalEvidence ? description.indexOf(optionalEvidence) : -1;
  if (optIdx !== -1) {
    ranges.push({
      start: optIdx,
      end: optIdx + optionalEvidence.length,
      kind: 'optional',
    });
  }

  ranges.sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const range of ranges) {
    if (range.start < cursor) continue;
    if (range.start > cursor) {
      segments.push({ text: description.slice(cursor, range.start), kind: 'plain' });
    }
    segments.push({
      text: description.slice(range.start, range.end),
      kind: range.kind,
    });
    cursor = range.end;
  }

  if (cursor < description.length) {
    segments.push({ text: description.slice(cursor), kind: 'plain' });
  }

  return segments;
}

export function HighlightedDescription({
  description,
  requiredEvidence,
  optionalEvidence,
}: HighlightedDescriptionProps) {
  const segments = splitEvidenceSegments(description, requiredEvidence, optionalEvidence);

  return (
    <div className="space-y-3">
      <p className="text-[15px] leading-[1.7] text-[#111827] max-w-[74ch]">
        {segments.map((seg, idx) => {
          if (seg.kind === 'required') {
            return (
              <mark
                key={idx}
                className="bg-[#F0FDF4] text-[#111827] underline decoration-[#15803D] decoration-2 underline-offset-4 px-0.5 rounded-[2px]"
              >
                {seg.text}
              </mark>
            );
          }
          if (seg.kind === 'optional') {
            return (
              <mark
                key={idx}
                className="bg-[#FFFBEB] text-[#111827] underline decoration-[#B45309] decoration-2 underline-offset-4 px-0.5 rounded-[2px]"
              >
                {seg.text}
              </mark>
            );
          }
          return <span key={idx}>{seg.text}</span>;
        })}
      </p>

      <div className="flex flex-wrap items-center gap-4 text-xs text-[#52525B]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-3.5 h-0.5 bg-[#15803D]" aria-hidden="true" />
          <span>Required skill evidence</span>
        </span>
        <span aria-hidden="true" className="text-[#D4D4D8]">
          ·
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-3.5 h-0.5 bg-[#B45309]" aria-hidden="true" />
          <span>Optional skill evidence</span>
        </span>
      </div>
    </div>
  );
}
