import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Box, Download, Trash2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface Row {
  id: string;
  user_id: string;
  file_name: string;
  storage_path: string;
  file_size: number;
  format: string;
  created_at: string;
}

const formatBytes = (n: number) => {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
};

export const SchematicViewerManager = () => {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("schematic_viewer_files")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      toast({ title: "Failed to load uploads", description: error.message, variant: "destructive" });
    } else {
      setRows((data as Row[]) || []);
    }
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const sign = async (path: string) => {
    const { data, error } = await supabase.storage
      .from("schematic-viewer")
      .createSignedUrl(path, 60 * 10);
    if (error || !data) throw error || new Error("Could not sign URL");
    return data.signedUrl;
  };

  const view3D = async (row: Row) => {
    try {
      const url = await sign(row.storage_path);
      window.open(`/3d-view?file=${encodeURIComponent(url)}`, "_blank");
    } catch (err) {
      toast({ title: "Couldn't open file", description: (err as Error).message, variant: "destructive" });
    }
  };

  const download = async (row: Row) => {
    try {
      const url = await sign(row.storage_path);
      const a = document.createElement("a");
      a.href = url;
      a.download = row.file_name;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      toast({ title: "Download failed", description: (err as Error).message, variant: "destructive" });
    }
  };

  const remove = async (row: Row) => {
    if (!confirm(`Delete "${row.file_name}"? This cannot be undone.`)) return;
    const { error: storageErr } = await supabase.storage
      .from("schematic-viewer")
      .remove([row.storage_path]);
    if (storageErr) {
      toast({ title: "Storage delete failed", description: storageErr.message, variant: "destructive" });
      return;
    }
    const { error: dbErr } = await supabase
      .from("schematic_viewer_files")
      .delete()
      .eq("id", row.id);
    if (dbErr) {
      toast({ title: "DB delete failed", description: dbErr.message, variant: "destructive" });
      return;
    }
    setRows((r) => r.filter((x) => x.id !== row.id));
    toast({ title: "Deleted" });
  };

  return (
    <Card className="border-0 block-shadow">
      <CardHeader>
        <CardTitle className="text-lg">3D Schematic Uploads</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="py-12 flex items-center justify-center text-muted-foreground gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No schematic files uploaded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 pr-3 font-medium">File</th>
                  <th className="py-2 pr-3 font-medium hidden sm:table-cell">Format</th>
                  <th className="py-2 pr-3 font-medium hidden sm:table-cell">Size</th>
                  <th className="py-2 pr-3 font-medium hidden md:table-cell">Uploaded</th>
                  <th className="py-2 pr-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b last:border-0">
                    <td className="py-2 pr-3 font-medium truncate max-w-[260px]">{row.file_name}</td>
                    <td className="py-2 pr-3 hidden sm:table-cell">{row.format}</td>
                    <td className="py-2 pr-3 hidden sm:table-cell">{formatBytes(row.file_size)}</td>
                    <td className="py-2 pr-3 hidden md:table-cell">
                      {new Date(row.created_at).toLocaleString()}
                    </td>
                    <td className="py-2 pr-3">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => view3D(row)} className="gap-1">
                          <Box className="h-3.5 w-3.5" /> View 3D
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => download(row)} className="gap-1">
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => remove(row)} className="gap-1 text-destructive hover:text-destructive">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default SchematicViewerManager;