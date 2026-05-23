import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "createList", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "description", type: "string" }, { name: "maxSpots", type: "uint256" }, { name: "requiresApproval", type: "bool" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "requestSpot", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "approveSpot", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "addr", type: "address" }], outputs: [] },
  { name: "addDirect", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "addr", type: "address" }], outputs: [] },
  { name: "closeList", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "lists", type: "function", stateMutability: "view", inputs: [{ name: "", type: "uint256" }], outputs: [{ name: "owner", type: "address" }, { name: "name", type: "string" }, { name: "description", type: "string" }, { name: "maxSpots", type: "uint256" }, { name: "filledSpots", type: "uint256" }, { name: "requiresApproval", type: "bool" }, { name: "isOpen", type: "bool" }, { name: "createdAt", type: "uint256" }] },
  { name: "getApproved", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "address[]" }] },
  { name: "getPending", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "address[]" }] },
  { name: "isApproved", type: "function", stateMutability: "view", inputs: [{ name: "", type: "uint256" }, { name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "hasPending", type: "function", stateMutability: "view", inputs: [{ name: "", type: "uint256" }, { name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "getMyListIds", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalLists", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#818cf8";

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"browse" | "manage" | "create">("browse");
  const [lookupId, setLookupId] = useState("");
  const [listName, setListName] = useState("");
  const [listDesc, setListDesc] = useState("");
  const [maxSpots, setMaxSpots] = useState(100);
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [, setApproveAddr] = useState("");
  const [addDirectAddr, setAddDirectAddr] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: totalData, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalLists" });
  const { data: myListIds, refetch: refetchMy } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyListIds", query: { enabled: !!address } });
  const { data: lookupList } = useReadContract({ address: ADDR, abi: ABI, functionName: "lists", args: lookupId ? [BigInt(lookupId)] : undefined, query: { enabled: !!lookupId } });
  const { data: approvedAddrs } = useReadContract({ address: ADDR, abi: ABI, functionName: "getApproved", args: lookupId ? [BigInt(lookupId)] : undefined, query: { enabled: !!lookupId } });
  const { data: pendingAddrs } = useReadContract({ address: ADDR, abi: ABI, functionName: "getPending", args: lookupId ? [BigInt(lookupId)] : undefined, query: { enabled: !!lookupId } });
  const { data: myApproved } = useReadContract({ address: ADDR, abi: ABI, functionName: "isApproved", args: lookupId && address ? [BigInt(lookupId), address] : undefined, query: { enabled: !!lookupId && !!address } });
  const { data: myPending } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasPending", args: lookupId && address ? [BigInt(lookupId), address] : undefined, query: { enabled: !!lookupId && !!address } });

  useEffect(() => { if (isSuccess) { refetch(); refetchMy(); setListName(""); setListDesc(""); setApproveAddr(""); setAddDirectAddr(""); setTxHash(undefined); } }, [isSuccess]);

  function doCreate() {
    writeContract({ address: ADDR, abi: ABI, functionName: "createList", args: [listName, listDesc, BigInt(maxSpots), requiresApproval] }, { onSuccess: h => setTxHash(h) });
  }

  const list = lookupList as any;
  const approved = (approvedAddrs as any[]) ?? [];
  const pending = (pendingAddrs as any[]) ?? [];
  const myIds = (myListIds as bigint[]) ?? [];
  const isOwner = list && address && list[0].toLowerCase() === address.toLowerCase();
  const pct = list ? Math.round(Number(list[4]) / Number(list[3]) * 100) : 0;

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>📝 MintList</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalData?.toString() ?? "0"} lists created</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["browse", "manage", "create"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#fff", fontWeight: 600, fontSize: 13, textTransform: "capitalize" }}>
              {t === "browse" ? "Browse" : t === "manage" ? "Manage" : "Create List"}
            </button>
          ))}
        </div>

        {tab === "browse" && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <input value={lookupId} onChange={e => setLookupId(e.target.value)} placeholder="Enter list ID to view" type="number" style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
            </div>
            {list && (
              <div style={{ background: "#1e293b", borderRadius: 12, padding: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                  <div style={{ fontWeight: 700, color: "#e2e8f0", fontSize: 16 }}>{list[1]}</div>
                  <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 8, background: list[6] ? "#22c55e22" : "#ef444422", color: list[6] ? "#22c55e" : "#ef4444" }}>{list[6] ? "Open" : "Closed"}</span>
                </div>
                {list[2] && <div style={{ fontSize: 13, color: "#64748b", marginBottom: 10 }}>{list[2]}</div>}
                <div style={{ background: "#334155", borderRadius: 4, height: 6, marginBottom: 8 }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: ACCENT, borderRadius: 4 }} />
                </div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 12 }}>
                  {list[4].toString()} / {list[3].toString()} spots • {list[5] ? "Requires approval" : "Auto-approve"} • by {shortAddr(list[0])}
                </div>
                {myApproved && <div style={{ color: "#4ade80", fontSize: 13, marginBottom: 8 }}>✅ You're on this list!</div>}
                {myPending && !myApproved && <div style={{ color: "#fbbf24", fontSize: 13, marginBottom: 8 }}>⏳ Your request is pending</div>}
                {!myApproved && !myPending && list[6] && address && (
                  <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "requestSpot", args: [BigInt(lookupId)] }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "8px 20px", background: ACCENT, color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 700 }}>
                    {isPending ? "..." : "Request Spot"}
                  </button>
                )}
                <div style={{ marginTop: 12, fontSize: 12, color: "#64748b" }}>Approved: {approved.map(shortAddr).join(", ") || "none"}</div>
                {isOwner && pending.length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ fontSize: 12, color: "#fbbf24", marginBottom: 6 }}>Pending ({pending.length}):</div>
                    {pending.map((a: string, i: number) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                        <span style={{ fontSize: 12, color: "#94a3b8" }}>{shortAddr(a)}</span>
                        <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "approveSpot", args: [BigInt(lookupId), a as `0x${string}`] }, { onSuccess: h => setTxHash(h) })} style={{ padding: "3px 10px", background: "#22c55e", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 11 }}>Approve</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {address && myIds.length > 0 && (
              <div style={{ marginTop: 16, color: "#94a3b8", fontSize: 13 }}>Your lists: [{myIds.map(id => id.toString()).join(", ")}]</div>
            )}
          </div>
        )}

        {tab === "manage" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 18 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet</div> : (
              <>
                <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 12 }}>Manage a list by ID</div>
                <div style={{ marginBottom: 10 }}>
                  <input value={lookupId} onChange={e => setLookupId(e.target.value)} placeholder="List ID" type="number" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "8px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                {isOwner && (
                  <div>
                    <div style={{ marginBottom: 10 }}>
                      <div style={{ color: "#64748b", fontSize: 12, marginBottom: 4 }}>Add address directly</div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <input value={addDirectAddr} onChange={e => setAddDirectAddr(e.target.value)} placeholder="0x..." style={{ flex: 1, background: "#0f172a", border: "1px solid #334155", borderRadius: 6, padding: "7px 10px", color: "#e2e8f0", fontSize: 12 }} />
                        <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "addDirect", args: [BigInt(lookupId), addDirectAddr as `0x${string}`] }, { onSuccess: h => setTxHash(h) })} disabled={!addDirectAddr || isPending} style={{ padding: "7px 14px", background: ACCENT, color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 600 }}>Add</button>
                      </div>
                    </div>
                    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "closeList", args: [BigInt(lookupId)] }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "7px 14px", background: "#ef4444", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12 }}>Close List</button>
                  </div>
                )}
                {lookupId && !isOwner && <div style={{ color: "#64748b", fontSize: 13, marginTop: 8 }}>You are not the owner of this list</div>}
              </>
            )}
          </div>
        )}

        {tab === "create" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>List name</div>
                  <input value={listName} onChange={e => setListName(e.target.value)} placeholder="e.g. Early Adopters, Season 1 WL" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Description</div>
                  <input value={listDesc} onChange={e => setListDesc(e.target.value)} placeholder="What is this list for?" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Max spots: <span style={{ color: ACCENT }}>{maxSpots}</span></div>
                  <input type="range" min={1} max={10000} value={maxSpots} onChange={e => setMaxSpots(Number(e.target.value))} style={{ width: "100%", accentColor: ACCENT }} />
                </div>
                <div style={{ marginBottom: 18, display: "flex", alignItems: "center", gap: 10 }}>
                  <button onClick={() => setRequiresApproval(!requiresApproval)} style={{ padding: "7px 14px", borderRadius: 6, border: `2px solid ${requiresApproval ? ACCENT : "#475569"}`, background: requiresApproval ? ACCENT + "22" : "transparent", color: requiresApproval ? ACCENT : "#64748b", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
                    {requiresApproval ? "Manual Approval" : "Auto-Approve"}
                  </button>
                  <span style={{ fontSize: 12, color: "#475569" }}>{requiresApproval ? "You approve each request" : "Anyone can join instantly"}</span>
                </div>
                <button onClick={doCreate} disabled={!listName || isPending} style={{ width: "100%", padding: 12, background: listName ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: listName ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Creating..." : isSuccess ? "✅ Created!" : "Create List"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
