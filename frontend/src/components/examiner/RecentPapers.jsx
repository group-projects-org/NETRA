import { FileText, MoreVertical } from "lucide-react";
export default function RecentPapers({
  Card,
  SectionHeader,
  StatusBadge,
  papers,
  openPaper,
  setPaperFilter,
  setView,
}) {
  return (
    <Card className="overflow-hidden">
      <SectionHeader
        icon={FileText}
        title="Recent Question Papers"
        action="View all"
        onAction={() => {
          setPaperFilter("All");
          setView("papers");
        }}
      />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left">
          <thead>
            <tr className="border-b border-border/60 bg-accent text-[11px] text-muted">
              {[
                "Paper ID",
                "Examination",
                "Subject",
                "Set",
                "Exam Schedule",
                "Current Stage",
                "Last Updated",
                "Actions",
              ].map((heading) => (
                <th key={heading} className="px-4 py-3 font-medium">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {papers.slice(0, 5).map((paper) => (
              <tr
                key={paper.id}
                className="border-b border-border/60 last:border-0 hover:bg-accent"
              >
                <td className="px-4 py-3 text-xs font-medium text-text">
                  {paper.id}
                </td>
                <td className="max-w-[150px] px-4 py-3 text-xs text-secondary">
                  {paper.examination}
                </td>
                <td className="px-4 py-3 text-xs text-secondary">
                  {paper.subject}
                </td>
                <td className="px-4 py-3 text-xs text-secondary">
                  {paper.set}
                </td>
                <td className="px-4 py-3 text-xs text-secondary">
                  <div>{paper.date}</div>
                  <div className="mt-0.5 text-[10px] text-muted">
                    {paper.shift} â€¢ {paper.time}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge stage={paper.stage} />
                </td>
                <td className="px-4 py-3 text-xs text-muted">
                  <div>{paper.updated}</div>
                  <div className="mt-0.5 text-[10px] text-muted">
                    {paper.updatedTime}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => openPaper(paper)}
                    className="rounded-md p-1.5 text-muted hover:bg-surface-elevated hover:text-text"
                  >
                    <MoreVertical size={17} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
