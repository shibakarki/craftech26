import { useState, useEffect, useRef, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAdmin } from '@/hooks/useAdmin';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from '@/hooks/use-toast';
import MinecraftIcon from './MinecraftIcon';
import { Plus, Trash2, Save, Search, Package, Pencil, X, Loader2 } from 'lucide-react';

interface MaterialEntry {
  id?: string;
  block_id: string;
  item_name: string;
  quantity: number;
  sort_order: number;
}

interface AdminMaterialEditorProps {
  buildId: string;
}

const AdminMaterialEditor = ({ buildId }: AdminMaterialEditorProps) => {
  const { isAdmin, loading: adminLoading } = useAdmin();
  const [materials, setMaterials] = useState<MaterialEntry[]>([]);
  const [loading, setLoading] = useState(true);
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
  const searchTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (isAdmin) fetchMaterials();
  }, [buildId, isAdmin]);

  const fetchMaterials = async () => {
    try {
      const { data, error } = await supabase
        .from('build_materials')
        .select('id, block_id, item_name, quantity, sort_order')
        .eq('build_id', buildId)
        .order('sort_order', { ascending: true });

      if (error) throw error;
      setMaterials((data || []).map(d => ({
        id: d.id,
        block_id: d.block_id || '',
        item_name: d.item_name || '',
        quantity: d.quantity || 0,
        sort_order: d.sort_order || 0,
      })));
    } catch (err) {
      console.error('Error fetching materials:', err);
    } finally {
      setLoading(false);
    }
  };

  const searchItems = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const { data, error } = await supabase
        .from('minecraft_items')
        .select('block_id, name, image_url')
        .ilike('name', `%${query}%`)
        .limit(20);

      if (error) throw error;
      setSearchResults(data || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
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
      const { data } = await supabase
        .from('minecraft_items')
        .select('block_id, name, image_url')
        .ilike('name', `%${value}%`)
        .limit(20);
      setIconSearchResults(data || []);
    }, 300);
  };

  const addItem = async () => {
    if (!selectedItem || addQuantity < 1) return;
    try {
      const newOrder = materials.length > 0 ? Math.max(...materials.map(m => m.sort_order)) + 1 : 0;
      const { data, error } = await supabase
        .from('build_materials')
        .insert({
          build_id: buildId,
          block_id: selectedItem.block_id,
          item_name: selectedItem.name,
          quantity: addQuantity,
          sort_order: newOrder,
          manually_edited: true,
          materials: [],
          total_blocks: addQuantity,
        })
        .select('id, block_id, item_name, quantity, sort_order')
        .single();

      if (error) throw error;
      setMaterials(prev => [...prev, {
        id: data.id,
        block_id: data.block_id || '',
        item_name: data.item_name || '',
        quantity: data.quantity || 0,
        sort_order: data.sort_order || 0,
      }]);
      setSelectedItem(null);
      setSearchTerm('');
      setSearchResults([]);
      setAddQuantity(1);
      toast({ title: 'Item added', description: `${selectedItem.name} added to material list` });
    } catch (err) {
      console.error(err);
      toast({ title: 'Error', description: 'Failed to add item', variant: 'destructive' });
    }
  };

  const updateQuantity = async (materialId: string, newQuantity: number) => {
    if (newQuantity < 0) return;
    try {
      const { error } = await supabase
        .from('build_materials')
        .update({ quantity: newQuantity, manually_edited: true, total_blocks: newQuantity })
        .eq('id', materialId);

      if (error) throw error;
      setMaterials(prev => prev.map(m => m.id === materialId ? { ...m, quantity: newQuantity } : m));
      setEditingQuantity(null);
    } catch {
      toast({ title: 'Error', description: 'Failed to update quantity', variant: 'destructive' });
    }
  };

  const removeItem = async (materialId: string) => {
    try {
      const { error } = await supabase
        .from('build_materials')
        .delete()
        .eq('id', materialId);

      if (error) throw error;
      setMaterials(prev => prev.filter(m => m.id !== materialId));
      toast({ title: 'Item removed' });
    } catch {
      toast({ title: 'Error', description: 'Failed to remove item', variant: 'destructive' });
    }
  };

  const changeIcon = async (materialId: string, newBlockId: string, newName: string) => {
    try {
      const { error } = await supabase
        .from('build_materials')
        .update({ block_id: newBlockId, item_name: newName, manually_edited: true })
        .eq('id', materialId);

      if (error) throw error;
      setMaterials(prev => prev.map(m => m.id === materialId ? { ...m, block_id: newBlockId, item_name: newName } : m));
      setReplacingIcon(null);
      setIconSearchTerm('');
      setIconSearchResults([]);
      toast({ title: 'Icon updated' });
    } catch {
      toast({ title: 'Error', description: 'Failed to update icon', variant: 'destructive' });
    }
  };

  if (adminLoading || !isAdmin) return null;

  return (
    <div className="bg-muted/50 rounded-lg sm:rounded-xl p-3 sm:p-4 border-2 border-dashed border-primary/30">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Pencil className="w-4 h-4 text-primary" />
          <h3 className="text-sm sm:text-base font-semibold">Material List Editor</h3>
          <Badge variant="outline" className="text-xs text-primary border-primary/50">Admin</Badge>
        </div>
        <Button
          variant={showAddPanel ? "secondary" : "outline"}
          size="sm"
          onClick={() => setShowAddPanel(!showAddPanel)}
          className="text-xs h-7 sm:h-8"
        >
          {showAddPanel ? <X className="w-3 h-3 mr-1" /> : <Plus className="w-3 h-3 mr-1" />}
          {showAddPanel ? 'Close' : 'Add Item'}
        </Button>
      </div>

      {/* Add Item Panel */}
      {showAddPanel && (
        <div className="mb-4 p-3 bg-background rounded-lg border border-border">
          <div className="relative mb-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search Minecraft items..."
              value={searchTerm}
              onChange={e => handleSearchChange(e.target.value)}
              className="pl-8 h-9 text-sm"
            />
          </div>

          {searching && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
              <Loader2 className="w-3 h-3 animate-spin" /> Searching...
            </div>
          )}

          {searchResults.length > 0 && !selectedItem && (
            <ScrollArea className="max-h-[200px]">
              <div className="space-y-1">
                {searchResults.map(item => (
                  <button
                    key={item.block_id}
                    onClick={() => { setSelectedItem({ block_id: item.block_id, name: item.name }); setSearchResults([]); }}
                    className="w-full flex items-center gap-2 p-2 rounded hover:bg-muted transition-colors text-left"
                  >
                    <div className="w-8 h-8 bg-muted rounded flex items-center justify-center flex-shrink-0 overflow-hidden">
                      <MinecraftIcon blockId={item.block_id} size={24} />
                    </div>
                    <span className="text-sm">{item.name}</span>
                    <span className="text-xs text-muted-foreground ml-auto">{item.block_id}</span>
                  </button>
                ))}
              </div>
            </ScrollArea>
          )}

          {selectedItem && (
            <div className="flex items-center gap-2 mt-2">
              <div className="flex items-center gap-2 flex-1 p-2 bg-muted rounded">
                <MinecraftIcon blockId={selectedItem.block_id} size={24} />
                <span className="text-sm font-medium">{selectedItem.name}</span>
                <button onClick={() => setSelectedItem(null)} className="ml-auto">
                  <X className="w-3 h-3 text-muted-foreground hover:text-destructive" />
                </button>
              </div>
              <Input
                type="number"
                min={1}
                value={addQuantity}
                onChange={e => setAddQuantity(parseInt(e.target.value) || 1)}
                className="w-20 h-9 text-sm"
                placeholder="Qty"
              />
              <Button size="sm" onClick={addItem} className="h-9">
                <Plus className="w-3 h-3 mr-1" /> Add
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Materials List */}
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading materials...
        </div>
      ) : materials.length === 0 ? (
        <div className="text-center py-6 text-muted-foreground text-sm">
          <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
          No materials yet. Click "Add Item" to start building the list.
        </div>
      ) : (
        <ScrollArea className="max-h-[400px]">
          <div className="space-y-1">
            {materials.map(item => (
              <div
                key={item.id}
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-background/50 transition-colors group"
              >
                {/* Icon - clickable to replace */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setReplacingIcon(replacingIcon === item.id ? null : item.id!);
                      setIconSearchTerm('');
                      setIconSearchResults([]);
                    }}
                    className="w-8 h-8 sm:w-10 sm:h-10 bg-muted rounded flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-primary/50 transition-all"
                    title="Click to change icon"
                  >
                    <MinecraftIcon blockId={item.block_id} size={32} />
                  </button>
                </div>

                {/* Name */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium truncate">{item.item_name || item.block_id}</p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground truncate">{item.block_id}</p>
                </div>

                {/* Quantity - inline editable */}
                <div className="flex items-center gap-1">
                  {editingQuantity === item.id ? (
                    <Input
                      type="number"
                      min={0}
                      defaultValue={item.quantity}
                      onBlur={e => updateQuantity(item.id!, parseInt(e.target.value) || 0)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') updateQuantity(item.id!, parseInt((e.target as HTMLInputElement).value) || 0);
                        if (e.key === 'Escape') setEditingQuantity(null);
                      }}
                      autoFocus
                      className="w-20 h-7 text-xs"
                    />
                  ) : (
                    <button
                      onClick={() => setEditingQuantity(item.id!)}
                      className="text-xs sm:text-sm font-bold px-2 py-1 rounded hover:bg-muted transition-colors"
                      title="Click to edit quantity"
                    >
                      {item.quantity.toLocaleString()}
                    </button>
                  )}
                </div>

                {/* Delete */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeItem(item.id!)}
                  className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </ScrollArea>
      )}

      {/* Icon replacement popover - shown below the list */}
      {replacingIcon && (
        <div className="mt-2 p-3 bg-background rounded-lg border border-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium">Replace icon for: {materials.find(m => m.id === replacingIcon)?.item_name}</span>
            <button onClick={() => { setReplacingIcon(null); setIconSearchTerm(''); setIconSearchResults([]); }}>
              <X className="w-3 h-3 text-muted-foreground" />
            </button>
          </div>
          <div className="relative mb-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search for replacement item..."
              value={iconSearchTerm}
              onChange={e => handleIconSearchChange(e.target.value)}
              className="pl-8 h-8 text-sm"
              autoFocus
            />
          </div>
          {iconSearchResults.length > 0 && (
            <ScrollArea className="max-h-[150px]">
              <div className="space-y-1">
                {iconSearchResults.map(item => (
                  <button
                    key={item.block_id}
                    onClick={() => changeIcon(replacingIcon, item.block_id, item.name)}
                    className="w-full flex items-center gap-2 p-1.5 rounded hover:bg-muted transition-colors text-left"
                  >
                    <div className="w-6 h-6 bg-muted rounded flex items-center justify-center overflow-hidden">
                      <MinecraftIcon blockId={item.block_id} size={20} />
                    </div>
                    <span className="text-xs">{item.name}</span>
                  </button>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminMaterialEditor;
