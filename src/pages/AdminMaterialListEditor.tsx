import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAdmin } from '@/hooks/useAdmin';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import Navigation from '@/components/Navigation';
import MinecraftIcon from '@/components/ToolkitIcon';
import { Plus, Trash2, Save, Search, Package, X, Loader2, ArrowLeft, Check, AlertCircle } from 'lucide-react';

interface MaterialEntry {
  id?: string;
  block_id: string;
  item_name: string;
  quantity: number;
  sort_order: number;
  _status?: 'added' | 'modified' | 'removing';
}

const AdminMaterialListEditor = () => {
  const { buildId } = useParams<{ buildId: string }>();
  const navigate = useNavigate();
  const { isAdmin, loading: adminLoading } = useAdmin();
  const [buildTitle, setBuildTitle] = useState('');
  const [buildThumbnail, setBuildThumbnail] = useState<string | null>(null);
  const [materials, setMaterials] = useState<MaterialEntry[]>([]);
  const [originalMaterials, setOriginalMaterials] = useState<MaterialEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ block_id: string; name: string; image_url: string | null }>>([]);
  const [searching, setSearching] = useState(false);
  const [addQuantity, setAddQuantity] = useState<number>(1);
  const [selectedItem, setSelectedItem] = useState<{ block_id: string; name: string } | null>(null);
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [editingQuantity, setEditingQuantity] = useState<string | null>(null);
  const [replacingIcon, setReplacingIcon] = useState<string | null>(null);
  const [iconSearchTerm, setIconSearchTerm] = useState('');
  const [iconSearchResults, setIconSearchResults] = useState<Array<{ block_id: string; name: string; image_url: string | null }>>([]);
  const [justSaved, setJustSaved] = useState<string | null>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const hasChanges = JSON.stringify(materials.filter(m => m._status !== 'removing').map(({ _status, ...rest }) => rest)) !== 
                     JSON.stringify(originalMaterials);

  useEffect(() => {
    if (!adminLoading && !isAdmin) navigate('/');
  }, [isAdmin, adminLoading, navigate]);

  useEffect(() => {
    if (isAdmin && buildId) {
      fetchBuildAndMaterials();
    }
  }, [buildId, isAdmin]);

  const fetchBuildAndMaterials = async () => {
    try {
      const [buildRes, matRes] = await Promise.all([
        supabase.from('builds').select('title, thumbnail_url').eq('id', buildId!).single(),
        supabase.from('build_materials').select('id, block_id, item_name, quantity, sort_order')
          .eq('build_id', buildId!).order('sort_order', { ascending: true }),
      ]);
      if (buildRes.data) {
        setBuildTitle(buildRes.data.title);
        setBuildThumbnail((buildRes.data as any).thumbnail_url || null);
      }
      const mats = (matRes.data || [])
        .filter(d => d.block_id) // only rows with an actual item (skip JSONB-only legacy rows)
        .map(d => ({
        id: d.id, block_id: d.block_id || '', item_name: d.item_name || '',
        quantity: d.quantity || 0, sort_order: d.sort_order || 0,
      }));
      setMaterials(mats);
      setOriginalMaterials(JSON.parse(JSON.stringify(mats)));
    } catch (err) {
      console.error('Error:', err);
      toast.error('Failed to load build data');
    } finally {
      setLoading(false);
    }
  };

  const searchItems = async (query: string) => {
    if (!query.trim()) { setSearchResults([]); return; }
    setSearching(true);
    try {
      const { data } = await supabase.from('minecraft_items').select('block_id, name, image_url')
        .ilike('name', `%${query}%`).limit(20);
      setSearchResults(data || []);
    } catch { setSearchResults([]); } finally { setSearching(false); }
  };

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => searchItems(value), 300);
  };

  const handleIconSearchChange = (value: string) => {
    setIconSearchTerm(value);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(async () => {
      if (!value.trim()) { setIconSearchResults([]); return; }
      const { data } = await supabase.from('minecraft_items').select('block_id, name, image_url')
        .ilike('name', `%${value}%`).limit(20);
      setIconSearchResults(data || []);
    }, 300);
  };

  const addItem = () => {
    if (!selectedItem || addQuantity < 1) return;
    const newOrder = materials.length > 0 ? Math.max(...materials.map(m => m.sort_order)) + 1 : 0;
    const tempId = `temp-${Date.now()}`;
    setMaterials(prev => [...prev, {
      id: tempId, block_id: selectedItem.block_id, item_name: selectedItem.name,
      quantity: addQuantity, sort_order: newOrder, _status: 'added',
    }]);
    setSelectedItem(null); setSearchTerm(''); setSearchResults([]); setAddQuantity(1);
    // Flash highlight
    setJustSaved(tempId);
    setTimeout(() => setJustSaved(null), 1500);
    toast.success(`${selectedItem.name} added`);
  };

  const updateQuantity = (materialId: string, newQuantity: number) => {
    if (newQuantity < 0) return;
    setMaterials(prev => prev.map(m => m.id === materialId 
      ? { ...m, quantity: newQuantity, _status: m._status === 'added' ? 'added' : 'modified' } : m));
    setEditingQuantity(null);
    setJustSaved(materialId);
    setTimeout(() => setJustSaved(null), 1500);
  };

  const removeItem = (materialId: string) => {
    // If it's a temp item, just remove it
    if (materialId.startsWith('temp-')) {
      setMaterials(prev => prev.filter(m => m.id !== materialId));
    } else {
      setMaterials(prev => prev.map(m => m.id === materialId ? { ...m, _status: 'removing' as const } : m));
      // Animate out then remove from view after delay
      setTimeout(() => {
        setMaterials(prev => prev.filter(m => m.id !== materialId || m._status !== 'removing'));
      }, 300);
    }
    toast.success('Item removed');
  };

  const changeIcon = (materialId: string, newBlockId: string, newName: string) => {
    setMaterials(prev => prev.map(m => m.id === materialId 
      ? { ...m, block_id: newBlockId, item_name: newName, _status: m._status === 'added' ? 'added' : 'modified' } : m));
    setReplacingIcon(null); setIconSearchTerm(''); setIconSearchResults([]);
    toast.success('Icon updated');
  };

  const handleSave = async () => {
    if (!buildId) return;
    setSaving(true);
    try {
      // Delete removed items
      const removedIds = originalMaterials
        .filter(om => !materials.find(m => m.id === om.id))
        .map(m => m.id!)
        .filter(Boolean);
      
      if (removedIds.length > 0) {
        const { error } = await supabase.from('build_materials').delete().in('id', removedIds);
        if (error) throw error;
      }

      // Update existing items
      for (const mat of materials.filter(m => !m.id?.startsWith('temp-') && m._status === 'modified')) {
        const { error } = await supabase.from('build_materials')
          .update({ quantity: mat.quantity, block_id: mat.block_id, item_name: mat.item_name, manually_edited: true, total_blocks: mat.quantity })
          .eq('id', mat.id!);
        if (error) throw error;
      }

      // Insert new items
      const newItems = materials.filter(m => m.id?.startsWith('temp-'));
      for (const mat of newItems) {
        const { data, error } = await supabase.from('build_materials')
          .insert({
            build_id: buildId, block_id: mat.block_id, item_name: mat.item_name,
            quantity: mat.quantity, sort_order: mat.sort_order, manually_edited: true,
            materials: [], total_blocks: mat.quantity,
          })
          .select('id').single();
        if (error) throw error;
        // Update the temp id to the real id
        mat.id = data.id;
      }

      // Clean up statuses and update original
      const cleaned = materials.filter(m => m._status !== 'removing').map(({ _status, ...rest }) => rest);
      setMaterials(cleaned);
      setOriginalMaterials(JSON.parse(JSON.stringify(cleaned)));
      toast.success('All changes saved successfully!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  if (adminLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container mx-auto px-4 py-8 pt-24 text-center">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
          <p className="text-muted-foreground mt-2">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) return null;

  const visibleMaterials = materials.filter(m => m._status !== 'removing');

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="pt-16 sm:pt-20 pb-8">
        <div className="max-w-3xl mx-auto px-3 sm:px-4 lg:px-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6">
            <div className="flex items-center gap-3 min-w-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/admin'))}
                className="shrink-0"
              >
                <ArrowLeft className="w-4 h-4 mr-1" /> Back
              </Button>
              {buildThumbnail && (
                <div className="hidden sm:block w-16 h-9 md:w-20 md:h-11 rounded-md overflow-hidden bg-muted shrink-0 ring-1 ring-border">
                  <img
                    src={buildThumbnail}
                    alt={buildTitle}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              )}
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg md:text-xl font-bold truncate">Edit Materials</h1>
                <p className="text-xs sm:text-sm text-muted-foreground truncate">{buildTitle}</p>
              </div>
            </div>
            {buildThumbnail && (
              <div className="sm:hidden -mt-1">
                <div className="w-full aspect-video max-h-32 rounded-md overflow-hidden bg-muted ring-1 ring-border">
                  <img src={buildThumbnail} alt={buildTitle} className="w-full h-full object-cover" loading="lazy" />
                </div>
              </div>
            )}
            <div className="flex items-center gap-2 shrink-0">
              {hasChanges && (
                <Badge variant="outline" className="text-xs border-amber-500/50 text-amber-600 dark:text-amber-400 animate-pulse">
                  <AlertCircle className="w-3 h-3 mr-1" /> Unsaved
                </Badge>
              )}
              <Button onClick={handleSave} disabled={saving || !hasChanges} size="sm" className="gap-1.5">
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>

          {/* Add Item Toggle */}
          <div className="mb-4">
            <Button
              variant={showAddPanel ? "secondary" : "outline"}
              size="sm"
              onClick={() => setShowAddPanel(!showAddPanel)}
              className="text-xs sm:text-sm"
            >
              {showAddPanel ? <X className="w-3.5 h-3.5 mr-1.5" /> : <Plus className="w-3.5 h-3.5 mr-1.5" />}
              {showAddPanel ? 'Close' : 'Add Item'}
            </Button>
          </div>

          {/* Add Item Panel */}
          {showAddPanel && (
            <div className="mb-4 p-3 sm:p-4 bg-muted/50 rounded-lg sm:rounded-xl border border-border">
              <div className="relative mb-2">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search Minecraft items..." value={searchTerm}
                  onChange={e => handleSearchChange(e.target.value)} className="pl-8 h-9 text-sm" />
              </div>
              {searching && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                  <Loader2 className="w-3 h-3 animate-spin" /> Searching...
                </div>
              )}
              {searchResults.length > 0 && !selectedItem && (
                <ScrollArea className="max-h-[200px] sm:max-h-[250px]">
                  <div className="space-y-1">
                    {searchResults.map(item => (
                      <button key={item.block_id}
                        onClick={() => { setSelectedItem({ block_id: item.block_id, name: item.name }); setSearchResults([]); }}
                        className="w-full flex items-center gap-2 p-2 rounded hover:bg-background transition-colors text-left">
                        <div className="w-8 h-8 bg-background rounded flex items-center justify-center shrink-0 overflow-hidden">
                          <MinecraftIcon blockId={item.block_id} size={24} />
                        </div>
                        <span className="text-sm truncate">{item.name}</span>
                        <span className="text-xs text-muted-foreground ml-auto shrink-0">{item.block_id}</span>
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              )}
              {selectedItem && (
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex items-center gap-2 flex-1 p-2 bg-background rounded min-w-0">
                    <MinecraftIcon blockId={selectedItem.block_id} size={24} />
                    <span className="text-sm font-medium truncate">{selectedItem.name}</span>
                    <button onClick={() => setSelectedItem(null)} className="ml-auto shrink-0">
                      <X className="w-3 h-3 text-muted-foreground hover:text-destructive" />
                    </button>
                  </div>
                  <Input type="number" min={1} value={addQuantity}
                    onChange={e => setAddQuantity(parseInt(e.target.value) || 1)}
                    className="w-20 h-9 text-sm shrink-0" placeholder="Qty" />
                  <Button size="sm" onClick={addItem} className="h-9 shrink-0">
                    <Plus className="w-3 h-3 mr-1" /> Add
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Materials List */}
          {visibleMaterials.length === 0 ? (
            <div className="text-center py-12 sm:py-16 text-muted-foreground">
              <Package className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm sm:text-base">No materials yet. Click "Add Item" to start.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {visibleMaterials.map(item => (
                <div
                  key={item.id}
                  className={`flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg transition-all duration-300 group
                    ${item._status === 'removing' ? 'opacity-0 scale-95 -translate-x-4' : ''}
                    ${justSaved === item.id ? 'bg-primary/10 ring-1 ring-primary/30' : 'hover:bg-muted/50'}
                    ${item._status === 'added' ? 'border-l-2 border-l-primary/50' : ''}
                    ${item._status === 'modified' ? 'border-l-2 border-l-amber-500/50' : ''}
                  `}
                >
                  {/* Icon */}
                  <button
                    onClick={() => {
                      setReplacingIcon(replacingIcon === item.id ? null : item.id!);
                      setIconSearchTerm(''); setIconSearchResults([]);
                    }}
                    className="w-10 h-10 sm:w-12 sm:h-12 bg-muted rounded-lg flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-primary/50 transition-all shrink-0"
                    title="Click to change icon"
                  >
                    <MinecraftIcon blockId={item.block_id} size={36} />
                  </button>

                  {/* Name */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm sm:text-base font-medium truncate">{item.item_name || item.block_id}</p>
                    <p className="text-[10px] sm:text-xs text-muted-foreground truncate">{item.block_id}</p>
                  </div>

                  {/* Quantity */}
                  <div className="flex items-center gap-1 shrink-0">
                    {editingQuantity === item.id ? (
                      <Input type="number" min={0} defaultValue={item.quantity}
                        onBlur={e => updateQuantity(item.id!, parseInt(e.target.value) || 0)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') updateQuantity(item.id!, parseInt((e.target as HTMLInputElement).value) || 0);
                          if (e.key === 'Escape') setEditingQuantity(null);
                        }}
                        autoFocus className="w-20 sm:w-24 h-8 text-sm" />
                    ) : (
                      <button onClick={() => setEditingQuantity(item.id!)}
                        className="text-sm sm:text-base font-bold px-2 sm:px-3 py-1 rounded hover:bg-muted transition-colors flex items-center gap-1"
                        title="Click to edit">
                        {item.quantity.toLocaleString()}
                        {justSaved === item.id && <Check className="w-3.5 h-3.5 text-primary" />}
                      </button>
                    )}
                  </div>

                  {/* Delete */}
                  <Button variant="ghost" size="sm" onClick={() => removeItem(item.id!)}
                    className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Icon replacement panel */}
          {replacingIcon && (
            <div className="mt-3 p-3 sm:p-4 bg-muted/50 rounded-lg sm:rounded-xl border border-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs sm:text-sm font-medium">
                  Replace icon for: {materials.find(m => m.id === replacingIcon)?.item_name}
                </span>
                <button onClick={() => { setReplacingIcon(null); setIconSearchTerm(''); setIconSearchResults([]); }}>
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
              <div className="relative mb-2">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search for replacement item..." value={iconSearchTerm}
                  onChange={e => handleIconSearchChange(e.target.value)} className="pl-8 h-9 text-sm" autoFocus />
              </div>
              {iconSearchResults.length > 0 && (
                <ScrollArea className="max-h-[150px] sm:max-h-[200px]">
                  <div className="space-y-1">
                    {iconSearchResults.map(item => (
                      <button key={item.block_id}
                        onClick={() => changeIcon(replacingIcon, item.block_id, item.name)}
                        className="w-full flex items-center gap-2 p-2 rounded hover:bg-background transition-colors text-left">
                        <div className="w-7 h-7 bg-background rounded flex items-center justify-center overflow-hidden">
                          <MinecraftIcon blockId={item.block_id} size={22} />
                        </div>
                        <span className="text-xs sm:text-sm">{item.name}</span>
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>
          )}

          {/* Bottom Save Bar (sticky on mobile) */}
          {hasChanges && (
            <div className="sticky bottom-4 mt-6 flex justify-end">
              <Button onClick={handleSave} disabled={saving} className="shadow-lg gap-1.5">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saving ? 'Saving...' : 'Save All Changes'}
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminMaterialListEditor;
