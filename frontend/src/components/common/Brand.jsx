import { ShieldCheck } from "lucide-react";

export default function Brand({ tagline, live = false }) {
  return (
    <div className="brand">
      <div className="icon-tile">
        <ShieldCheck size={20} />
      </div>
      <div>
        <span className="brand__name">
          N.E.T.R.A.
          {live && <span className="h-2 w-2 rounded-full bg-success animate-pulse" />}
        </span>
        {tagline && <span className="brand__tagline">{tagline}</span>}
      </div>
    </div>
  );
}
