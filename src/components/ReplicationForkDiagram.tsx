import { type ReplicationTopicId } from '../dna/replicationEducation';

interface ReplicationForkDiagramProps {
  activeTopic: ReplicationTopicId;
}

const SVG_W = 340;
const SVG_H = 236;

export function ReplicationForkDiagram({ activeTopic }: ReplicationForkDiagramProps) {
  const focusLeading = activeTopic === 'leading';
  const focusLagging = activeTopic === 'lagging';
  const focusOkazaki = activeTopic === 'okazaki';
  const focusPolymerase = activeTopic === 'polymerase';
  const focusPolarity = activeTopic === 'polarity';

  const topTemplateOpacity = focusLagging || focusOkazaki ? 0.45 : 1;
  const bottomTemplateOpacity = focusLeading ? 0.45 : 1;
  const leadingDaughterOpacity = focusLagging || focusOkazaki ? 0.35 : focusPolarity ? 0.65 : 1;
  const laggingDaughterOpacity = focusLeading ? 0.35 : focusPolarity ? 0.65 : 1;
  const okazakiHighlight = focusLagging || focusOkazaki;

  const leadingTicks = [36, 52, 68, 84, 100, 116, 132, 148, 164, 180, 196];
  const olderOkazakiTicks = [44, 58, 72, 86, 100];
  const newerOkazakiTicks = [134, 148, 162, 176, 190];
  const duplexRungs = [256, 268, 280, 292, 304, 314];

  return (
    <div data-testid="replication-fork-diagram" data-active-topic={activeTopic} className="space-y-1.5">
      <div className="rounded-lg border border-[#1E3152] bg-[#071426]/95 p-2">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          role="img"
          aria-label="Schematic DNA replication fork advancing rightward showing antiparallel templates, continuous 5-prime to 3-prime leading strand, and discontinuous 5-prime to 3-prime Okazaki fragments on the lagging strand"
          className="w-full h-auto block select-none"
        >
          <defs>
            <marker
              id="fork-arrow-cyan"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#56D9F0" />
            </marker>
            <marker
              id="synth-arrow-emerald"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#34D399" />
            </marker>
            <marker
              id="read-arrow-amber"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="4.5"
              markerHeight="4.5"
              orient="auto"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#FBBF24" />
            </marker>
          </defs>

          {/* Legend Row 1 & 2 */}
          <g className="font-mono text-[6.8px]">
            <line
              x1={10}
              y1={11}
              x2={27}
              y2={11}
              stroke="#56D9F0"
              strokeWidth={1.6}
              strokeDasharray="3 1.8"
              markerEnd="url(#fork-arrow-cyan)"
            />
            <text x={32} y={13.5} className="fill-cyan-300">
              Fork moves →
            </text>

            <line
              x1={102}
              y1={11}
              x2={120}
              y2={11}
              stroke="#34D399"
              strokeWidth={2.2}
              markerEnd="url(#synth-arrow-emerald)"
            />
            <text x={125} y={13.5} className="fill-emerald-300">
              5′→3′ DNA synthesis
            </text>

            <rect x={228} y={8} width={12} height={5.5} rx={1.8} fill="#C084FC" />
            <text x={244} y={13.5} className="fill-purple-300">
              RNA primer
            </text>

            <line
              x1={10}
              y1={23}
              x2={27}
              y2={23}
              stroke="#FBBF24"
              strokeWidth={1.4}
              strokeDasharray="1.8 2"
              markerEnd="url(#read-arrow-amber)"
            />
            <text x={32} y={25.5} className="fill-amber-300">
              3′→5′ template read
            </text>

            <polygon points="146,20 150,23 146,26 142,23" fill="#FBBF24" />
            <text x={155} y={25.5} className="fill-amber-200">
              DNA ligase nick seal
            </text>
          </g>

          <line x1={8} y1={31} x2={332} y2={31} stroke="#1E3152" strokeWidth={1} />

          {/* Fork movement banner & helicase unwinding vertex */}
          <g>
            <text
              x={252}
              y={42}
              textAnchor="middle"
              className="fill-[#7CE4F5] font-mono text-[7px] font-semibold"
            >
              Fork advances
            </text>
            <line
              x1={222}
              y1={48}
              x2={284}
              y2={48}
              stroke="#56D9F0"
              strokeWidth={1.7}
              strokeDasharray="3.5 2.2"
              markerEnd="url(#fork-arrow-cyan)"
            />

            {/* Unwinding vertex arrow */}
            <polygon
              points="220,121 233,126 220,131"
              fill="#56D9F0"
              fillOpacity={0.22}
              stroke="#56D9F0"
              strokeWidth={1.1}
            />
            <line
              x1={234}
              y1={126}
              x2={249}
              y2={126}
              stroke="#56D9F0"
              strokeWidth={1.4}
              strokeDasharray="2.5 1.8"
              markerEnd="url(#fork-arrow-cyan)"
            />
          </g>

          {/* Parental double-stranded DNA duplex (right side) */}
          <g opacity={focusLeading || focusLagging || focusOkazaki ? 0.72 : 1}>
            {duplexRungs.map((rx) => (
              <line
                key={rx}
                x1={rx}
                y1={115}
                x2={rx}
                y2={137}
                stroke="#475569"
                strokeWidth={1.1}
              />
            ))}
          </g>

          {/* TOP PARENTAL TEMPLATE (Leading template: 3' left -> 5' fork/right) */}
          <g data-testid="fork-leading-template" opacity={topTemplateOpacity}>
            <path
              d="M 24 64 L 214 64 L 248 114 L 318 114"
              fill="none"
              stroke="#E2A83E"
              strokeWidth={focusPolarity || focusLeading ? 2.8 : 2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text
              x={13}
              y={67}
              textAnchor="middle"
              className="fill-[#FCD34D] font-mono text-[9px] font-bold"
            >
              3′
            </text>
            <text
              x={327}
              y={117}
              textAnchor="middle"
              className="fill-[#FCD34D] font-mono text-[9px] font-bold"
            >
              5′
            </text>

            {/* Template read 3' -> 5' rightward toward fork */}
            <text
              x={124}
              y={44}
              textAnchor="middle"
              className="fill-[#FBBF24] font-mono text-[6.7px]"
            >
              Template read 3′→5′
            </text>
            <line
              x1={76}
              y1={51}
              x2={172}
              y2={51}
              stroke="#FBBF24"
              strokeWidth={1.4}
              strokeDasharray="2 2"
              markerEnd="url(#read-arrow-amber)"
            />
          </g>

          {/* TOP DAUGHTER STRAND: LEADING STRAND (Continuous 5' -> 3' toward fork) */}
          <g data-testid="fork-leading-strand" opacity={leadingDaughterOpacity}>
            {leadingTicks.map((tx) => (
              <line
                key={tx}
                x1={tx}
                y1={65}
                x2={tx}
                y2={81}
                stroke="#334155"
                strokeWidth={1}
              />
            ))}

            <text
              x={13}
              y={85}
              textAnchor="middle"
              className="fill-[#6EE7B7] font-mono text-[9px] font-bold"
            >
              5′
            </text>

            {/* Single initial RNA primer at left 5' origin */}
            <rect
              x={24}
              y={79}
              width={30}
              height={6}
              rx={2}
              fill="#C084FC"
              stroke="#E9D5FF"
              strokeWidth={0.5}
            />

            {/* Continuous 5' -> 3' DNA synthesis toward fork */}
            <line
              x1={55}
              y1={82}
              x2={201}
              y2={82}
              stroke="#34D399"
              strokeWidth={focusLeading || focusPolymerase ? 3.2 : 2.6}
              markerEnd="url(#synth-arrow-emerald)"
            />

            {focusPolymerase && (
              <circle
                cx={205}
                cy={82}
                r={7.5}
                fill="#56D9F0"
                fillOpacity={0.18}
                stroke="#56D9F0"
                strokeWidth={1.5}
              />
            )}

            <text
              x={39}
              y={97}
              textAnchor="middle"
              className="fill-purple-300 font-mono text-[6.4px]"
            >
              RNA primer
            </text>
            <text
              x={124}
              y={97}
              textAnchor="middle"
              className="fill-emerald-300 font-mono text-[6.7px] font-semibold"
            >
              Leading: 5′→3′ continuous
            </text>
            <text
              x={204}
              y={97}
              textAnchor="middle"
              className="fill-[#6EE7B7] font-mono text-[7.3px] font-semibold"
            >
              3′-OH
            </text>
          </g>

          {/* BOTTOM PARENTAL TEMPLATE (Lagging template: 5' left -> 3' fork/right) */}
          <g data-testid="fork-lagging-template" opacity={bottomTemplateOpacity}>
            <path
              d="M 24 190 L 214 190 L 248 138 L 318 138"
              fill="none"
              stroke="#E05A6D"
              strokeWidth={focusPolarity || focusLagging ? 2.8 : 2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text
              x={13}
              y={193}
              textAnchor="middle"
              className="fill-[#FDA4AF] font-mono text-[9px] font-bold"
            >
              5′
            </text>
            <text
              x={327}
              y={141}
              textAnchor="middle"
              className="fill-[#FDA4AF] font-mono text-[9px] font-bold"
            >
              3′
            </text>

            {/* Template read 3' -> 5' leftward away from fork */}
            <line
              x1={174}
              y1={203}
              x2={78}
              y2={203}
              stroke="#FBBF24"
              strokeWidth={1.4}
              strokeDasharray="2 2"
              markerEnd="url(#read-arrow-amber)"
            />
            <text
              x={126}
              y={214}
              textAnchor="middle"
              className="fill-[#FBBF24] font-mono text-[6.7px]"
            >
              Template read 3′→5′ (away from fork)
            </text>
          </g>

          {/* BOTTOM DAUGHTER STRAND: LAGGING STRAND (Okazaki fragments 5'->3' away from fork) */}
          <g data-testid="fork-lagging-strand" opacity={laggingDaughterOpacity}>
            {/* Older Okazaki Fragment (left) */}
            {olderOkazakiTicks.map((tx) => (
              <line
                key={tx}
                x1={tx}
                y1={171}
                x2={tx}
                y2={189}
                stroke="#334155"
                strokeWidth={1}
              />
            ))}
            <text
              x={22}
              y={173}
              textAnchor="middle"
              className="fill-[#6EE7B7] font-mono text-[7.1px] font-semibold"
            >
              3′-OH
            </text>
            <line
              x1={86}
              y1={170}
              x2={40}
              y2={170}
              stroke="#34D399"
              strokeWidth={okazakiHighlight || focusPolymerase ? 3.1 : 2.5}
              markerEnd="url(#synth-arrow-emerald)"
            />
            <rect
              x={87}
              y={167}
              width={19}
              height={6}
              rx={2}
              fill="#C084FC"
              stroke="#E9D5FF"
              strokeWidth={0.5}
            />
            <text
              x={96}
              y={161}
              textAnchor="middle"
              className="fill-[#D8B4FE] font-mono text-[7.5px] font-bold"
            >
              5′
            </text>

            {/* DNA ligase nick & marker between adjacent Okazaki fragments */}
            <g data-testid="fork-dna-ligase-marker">
              <line
                x1={115}
                y1={148}
                x2={115}
                y2={164}
                stroke="#FBBF24"
                strokeWidth={1}
                strokeDasharray="1.8 1.5"
              />
              <polygon
                points="115,165 119.5,170 115,175 110.5,170"
                fill={okazakiHighlight ? '#FBBF24' : '#78350F'}
                stroke="#FDE68A"
                strokeWidth={1}
              />
              <text
                x={115}
                y={135}
                textAnchor="middle"
                className="fill-[#FDE68A] font-mono text-[6.8px] font-semibold"
              >
                DNA ligase
              </text>
              <text
                x={115}
                y={144}
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[6.2px]"
              >
                seals nick
              </text>
            </g>

            {/* Newer Okazaki Fragment (right, closer to fork) */}
            {newerOkazakiTicks.map((tx) => (
              <line
                key={tx}
                x1={tx}
                y1={171}
                x2={tx}
                y2={189}
                stroke="#334155"
                strokeWidth={1}
              />
            ))}
            <text
              x={138}
              y={161}
              textAnchor="middle"
              className="fill-[#6EE7B7] font-mono text-[7.1px] font-semibold"
            >
              3′-OH
            </text>
            <line
              x1={176}
              y1={170}
              x2={130}
              y2={170}
              stroke="#34D399"
              strokeWidth={okazakiHighlight || focusPolymerase ? 3.1 : 2.5}
              markerEnd="url(#synth-arrow-emerald)"
            />
            {focusPolymerase && (
              <circle
                cx={127}
                cy={170}
                r={7.5}
                fill="#56D9F0"
                fillOpacity={0.18}
                stroke="#56D9F0"
                strokeWidth={1.5}
              />
            )}
            <rect
              x={177}
              y={167}
              width={19}
              height={6}
              rx={2}
              fill="#C084FC"
              stroke="#E9D5FF"
              strokeWidth={0.5}
            />
            <text
              x={187}
              y={161}
              textAnchor="middle"
              className="fill-[#D8B4FE] font-mono text-[7.5px] font-bold"
            >
              5′
            </text>
            <text
              x={187}
              y={149}
              textAnchor="middle"
              className="fill-purple-300 font-mono text-[6.4px]"
            >
              RNA primers
            </text>
          </g>

          <text
            x={170}
            y={229}
            textAnchor="middle"
            className="fill-slate-300 font-mono text-[6.7px]"
          >
            Lagging strand: Okazaki fragments (5′→3′ away from fork)
          </text>
        </svg>

        <p className="mt-1 text-center font-mono text-[9.5px] text-slate-400 select-text">
          Educational 2D replication-fork schematic (not drawn to scale; both strands grow 5′→3′).
        </p>
      </div>
    </div>
  );
}
