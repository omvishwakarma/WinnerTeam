"use client";

import { useEffect, useState } from "react";
import { Banner, PageHeader } from "@/components/ui";
import { roleLabel } from "@/lib/constants";
import { api } from "@/lib/client-api";
import type { TreeNode } from "@/lib/types";

export function TeamTree() {
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancel = false;
    api<{ tree: TreeNode[] }>("/api/team")
      .then((data) => {
        if (cancel) return;
        setTree(data.tree);
        setLoaded(true);
      })
      .catch((caught) => {
        if (!cancel) setError(caught instanceof Error ? caught.message : "Could not load the team.");
      });
    return () => {
      cancel = true;
    };
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Hierarchy"
        title="The line"
        text="A team leader can report to an admin or to another team leader, so the chain can run as deep as the company needs. Executives sit under a team leader."
      />
      {error ? <Banner>{error}</Banner> : null}
      {!loaded && !error ? <p className="text-sm text-ink/60">Loading the team…</p> : null}
      {loaded && tree.length === 0 ? <p className="text-sm text-ink/60">No one is on this line yet.</p> : null}
      <ul className="grid gap-3">
        {tree.map((node) => (
          <Branch key={node.id} node={node} />
        ))}
      </ul>
    </div>
  );
}

function Branch({ node }: { node: TreeNode }) {
  return (
    <li>
      <article className={`rounded-2xl border border-line bg-card p-4 ${node.active ? "" : "opacity-60"}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-medium">{node.name}</h2>
            <p className="text-sm text-ink/60">
              {roleLabel(node.role)}
              {node.active ? "" : " · inactive"} · {node.email}
            </p>
          </div>
          <p className="rounded-full bg-paper px-3 py-1 text-xs font-medium text-ink/70">
            {node.leadCount === 1 ? "1 lead" : `${node.leadCount} leads`}
          </p>
        </div>
      </article>
      {node.children.length > 0 ? (
        <ul className="mt-3 ml-4 grid gap-3 border-l border-line pl-4">
          {node.children.map((child) => (
            <Branch key={child.id} node={child} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}
