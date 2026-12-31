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
        <table className="data-table min-w-[850px]">
          <thead>
            <tr>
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
                <th key={heading}>
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {papers.slice(0, 5).map((paper) => (
              <tr key={paper.id}>
                <td className="font-medium text-text">
                  {paper.id}
                </td>
                <td className="max-w-[150px]">
                  {paper.examination}
                </td>
                <td>
                  {paper.subject}
                </td>
                <td>
                  {paper.set}
                </td>
                <td>
                  <div>{paper.date}</div>
                  <div className="mt-0.5 text-2xs">
                    {paper.shift} • {paper.time}
                  </div>
                </td>
                <td>
                  <StatusBadge stage={paper.stage} />
                </td>
                <td>
                  <div>{paper.updated}</div>
                  <div className="mt-0.5 text-2xs">
                    {paper.updatedTime}
                  </div>
                </td>
                <td>
                  <button
                    onClick={() => openPaper(paper)}
                    aria-label="Open paper"
                    className="icon-button"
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
