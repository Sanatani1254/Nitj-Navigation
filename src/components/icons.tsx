import {
  BookOpen,
  Building2,
  BedDouble,
  Landmark,
  Trophy,
  Coffee,
  Cpu,
  DoorOpen,
  Hospital,
  GraduationCap,
  Monitor,
  MapPin,
} from "lucide-react";
export function symbol(id: string) {
  return (
    (
      {
        cs: [Monitor, "#2364df"],
        lib: [BookOpen, "#8152d3"],
        h1: [BedDouble, "#e78736"],
        h2: [BedDouble, "#e78736"],
        sport: [Trophy, "#219459"],
        admin: [Landmark, "#3977ae"],
        food: [Coffee, "#ce6942"],
        ee: [Cpu, "#148d8b"],
        gate: [MapPin, "#506481"],
        health: [Hospital, "#de5353"],
      } as const
    )[id as "cs"] ?? [id.startsWith("p") ? GraduationCap : DoorOpen, "#2364df"]
  );
}
export function Thumb({ id }: { id: string }) {
  const [Icon, color] = symbol(id);
  if (!["cs", "lib", "h1", "admin", "sport", "h2"].includes(id))
    return (
      <span className="thumb" style={{ background: color + "18", color }}>
        <Icon />
      </span>
    );
  const library = id === "lib",
    admin = id === "admin",
    sport = id === "sport";
  return (
    <svg
      className="thumb"
      viewBox="0 0 68 54"
      style={{
        background: library ? "#f1ebfc" : sport ? "#ddf6ed" : "#e1f2ff",
      }}
    >
      <circle cx="51" cy="12" r="6" fill="#fff" />
      <path d="M0 43Q25 33 68 42V54H0" fill="#a8d9ae" />
      {sport ? (
        <>
          <ellipse cx="34" cy="35" rx="30" ry="14" fill="#e29469" />
          <ellipse
            cx="34"
            cy="35"
            rx="23"
            ry="10"
            fill="#58b377"
            stroke="white"
          />
          <path
            d="M34 25V45M10 27V9h12M58 27V9H46"
            stroke="#537594"
            fill="none"
            strokeWidth="2"
          />
        </>
      ) : (
        <>
          <rect
            x="9"
            y="20"
            width="50"
            height="24"
            fill={
              admin
                ? "#efbb94"
                : library
                  ? "#bda5db"
                  : id === "cs"
                    ? "#8fb8e3"
                    : "#de9165"
            }
          />
          {[0, 1, 2].map((row) =>
            [0, 1, 2, 3, 4, 5, 6].map((i) => (
              <rect
                key={i}
                x={12 + i * 6.6}
                y={23 + row * 7}
                width="4"
                height="4"
                fill="#456288"
              />
            )),
          )}
          <path
            d="M21 44V14H47V44"
            fill={id === "cs" ? "#f4faff" : "#fff1d9"}
          />
          {library || admin ? (
            <>
              <path d="M16 17L34 6L52 17Z" fill={color} />
              {[23, 30, 37, 44].map((x) => (
                <rect key={x} x={x} y="19" width="3" height="24" fill={color} />
              ))}
            </>
          ) : (
            <path
              fill="#4274a9"
              d="M25 17h18v5H25zm0 8h18v5H25zm3 9h12v10H28z"
            />
          )}
          <path d="M29 44H39L48 54H20Z" fill="#f5f1dd" />
          {[7, 60].map((x) => (
            <g key={x}>
              <path d={`M${x} 33v13`} stroke="#577c68" strokeWidth="2" />
              <ellipse cx={x} cy="31" rx="5" ry="9" fill="#4bab79" />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
