import { useState, useMemo, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Package, AlertCircle, Loader2, Download, ChevronDown, ChevronUp, Box, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSchematicParser } from '@/hooks/useSchematicParser';
import IsometricBlockIcon from './IsometricBlockIcon';

interface MaterialListProps {
  schematicUrl: string | null | undefined;
  buildTitle?: string;
  buildId?: string;
  hideView3D?: boolean;
  /** Tailwind height class for the scrollable list area. */
  scrollHeightClass?: string;
  /** Extra classes for the outer container. */
  className?: string;
  /** Only title + collapse toggle + the list itself. */
  minimal?: boolean;
}


// Format large numbers with commas
const formatQuantity = (num: number): string => {
  return num.toLocaleString();
};

const STACK = 64;
const SHULKER = STACK * 27; // 1728

// Calculate stacks and remaining items
const getStackInfo = (quantity: number, stackSize: number = STACK): string => {
  const stacks = Math.floor(quantity / stackSize);
  const remaining = quantity % stackSize;

  if (stacks === 0) return `${quantity}`;
  if (remaining === 0) return `${stacks} stack${stacks > 1 ? 's' : ''}`;
  return `${stacks} stack${stacks > 1 ? 's' : ''} + ${remaining}`;
};

// Shulker box breakdown: N shulkers + M stacks + K items
const getShulkerInfo = (quantity: number): string => {
  const shulkers = Math.floor(quantity / SHULKER);
  const stacks = Math.floor((quantity % SHULKER) / STACK);
  const items = quantity % STACK;
  const parts: string[] = [];
  if (shulkers) parts.push(`${shulkers} shulker${shulkers > 1 ? 's' : ''}`);
  if (stacks) parts.push(`${stacks} stack${stacks > 1 ? 's' : ''}`);
  if (items || parts.length === 0) parts.push(`${items}`);
  return parts.join(' + ');
};

const MaterialList = ({ schematicUrl, buildTitle, buildId, hideView3D, scrollHeightClass = 'h-[300px] sm:h-[400px]', className = '', minimal = false }: MaterialListProps) => {
  const { materials, error, isLoading } = useSchematicParser(schematicUrl, buildId);
  const [searchTerm, setSearchTerm] = useState('');
  const [isExpanded, setIsExpanded] = useState(true);
  const [unit, setUnit] = useState<'stacks' | 'shulkers'>('stacks');
  const [gathered, setGathered] = useState<Set<string>>(new Set());
  const navigate = useNavigate();

  const storageKey = useMemo(
    () => `craftech:materials-progress:${buildId || schematicUrl || 'local'}`,
    [buildId, schematicUrl]
  );

  // Load saved progress
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setGathered(new Set(raw ? (JSON.parse(raw) as string[]) : []));
    } catch {
      setGathered(new Set());
    }
  }, [storageKey]);

  const persist = useCallback(
    (next: Set<string>) => {
      setGathered(next);
      try {
        localStorage.setItem(storageKey, JSON.stringify([...next]));
      } catch {
        /* storage unavailable */
      }
    },
    [storageKey]
  );

  const toggleGathered = (blockId: string) => {
    const next = new Set(gathered);
    next.has(blockId) ? next.delete(blockId) : next.add(blockId);
    persist(next);
  };

  // Filter materials based on search
  const filteredMaterials = useMemo(() => {
    if (!searchTerm.trim()) return materials;
    const term = searchTerm.toLowerCase();
    return materials.filter(
      item =>
        item.displayName.toLowerCase().includes(term) ||
        item.blockId.toLowerCase().includes(term)
    );
  }, [materials, searchTerm]);

  // Calculate totals
  const totalBlocks = useMemo(() => {
    return materials.reduce((sum, item) => sum + item.quantity, 0);
  }, [materials]);

  const gatheredBlocks = useMemo(
    () => materials.reduce((sum, item) => (gathered.has(item.blockId) ? sum + item.quantity : sum), 0),
    [materials, gathered]
  );
  const gatheredTypes = useMemo(
    () => materials.filter(item => gathered.has(item.blockId)).length,
    [materials, gathered]
  );
  const progressPct = totalBlocks > 0 ? Math.round((gatheredBlocks / totalBlocks) * 100) : 0;

  // Export materials as CSV
  const exportCSV = () => {
    const headers = ['Block Name', 'Block ID', 'Quantity', 'Stacks', 'Shulkers', 'Gathered'];
    const rows = materials.map(item => [
      item.displayName,
      item.blockId,
      item.quantity.toString(),
      getStackInfo(item.quantity),
      getShulkerInfo(item.quantity),
      gathered.has(item.blockId) ? 'yes' : 'no',
    ]);
    
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `${buildTitle || 'schematic'}-materials.csv`;
    a.click();
    
    URL.revokeObjectURL(url);
  };

  // No schematic uploaded
  if (!schematicUrl && materials.length === 0 && !isLoading) {
    return null;
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="bg-muted/50 rounded-lg sm:rounded-xl p-4 sm:p-6">
        <div className="flex items-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Loading materials...</span>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-muted/50 rounded-lg sm:rounded-xl p-4 sm:p-6">
        <div className="flex items-center gap-3 text-destructive">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium">Unable to parse schematic</p>
            <p className="text-xs text-muted-foreground mt-1">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  // No materials found
  if (materials.length === 0) {
    return (
      <div className="bg-muted/50 rounded-lg sm:rounded-xl p-4 sm:p-6">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Package className="w-5 h-5" />
          <span className="text-sm">No materials found in schematic</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-muted/50 rounded-lg sm:rounded-xl p-3 sm:p-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-2 hover:text-primary transition-colors min-w-0"
        >
          <Package className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
          <h3 className="text-sm sm:text-base font-semibold">{minimal ? 'Material list' : 'Required Materials'}</h3>
          {!minimal && (
            <Badge variant="secondary" className="text-xs ml-1">
              {materials.length} types
            </Badge>
          )}
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
        </button>
        
        {!minimal && (
          <div className="flex items-center gap-1.5 sm:gap-2">
            {schematicUrl && !hideView3D && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/3d-view?file=${encodeURIComponent(schematicUrl)}`)}
                className="text-xs h-7 sm:h-8"
              >
                <Box className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                <span className="hidden xs:inline">View </span>3D
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={exportCSV}
              className="text-xs h-7 sm:h-8"
            >
              <Download className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
              <span className="hidden xs:inline">Export</span> CSV
            </Button>
          </div>
        )}
      </div>


      {isExpanded && (
        <>
          {!minimal && (
          <>
          {/* Stats bar */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-4 mb-3 text-xs sm:text-sm text-muted-foreground">
            <span>Total blocks: <strong className="text-foreground">{formatQuantity(totalBlocks)}</strong></span>
            <span>Unique types: <strong className="text-foreground">{materials.length}</strong></span>
            <div className="ml-auto flex items-center gap-1 rounded-full bg-background/70 p-0.5">
              {(['stacks', 'shulkers'] as const).map(u => (
                <button
                  key={u}
                  onClick={() => setUnit(u)}
                  className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs capitalize transition-colors ${
                    unit === u ? 'bg-primary text-primary-foreground' : 'hover:text-foreground'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          {/* Gathering progress */}
          <div className="mb-3 rounded-lg bg-background/60 p-2.5">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs sm:text-sm font-medium">
                Gathering progress
                <span className="text-muted-foreground font-normal ml-2">
                  {gatheredTypes}/{materials.length} types · {formatQuantity(gatheredBlocks)}/{formatQuantity(totalBlocks)} blocks
                </span>
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold tabular-nums">{progressPct}%</span>
                {gathered.size > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-1.5 text-[10px]"
                    onClick={() => persist(new Set())}
                  >
                    <RotateCcw className="w-3 h-3 mr-1" /> Reset
                  </Button>
                )}
              </div>
            </div>
            <Progress value={progressPct} className="h-2" />
          </div>

          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search materials..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-8 h-8 sm:h-9 text-sm"
            />
          </div>
          </>
          )}


          {/* Materials list */}
          <ScrollArea className={`${scrollHeightClass} pr-2`}>
            <div className="space-y-1">
              {filteredMaterials.map((item, index) => (
                <div
                  key={item.blockId}
                  className={`flex items-center gap-2 sm:gap-3 p-2 rounded-lg hover:bg-background/50 transition-colors ${
                    gathered.has(item.blockId) ? 'opacity-60' : ''
                  }`}
                >
                  {!minimal && (
                    <>
                      {/* Gathered checkbox */}
                      <Checkbox
                        checked={gathered.has(item.blockId)}
                        onCheckedChange={() => toggleGathered(item.blockId)}
                        aria-label={`Mark ${item.displayName} as gathered`}
                        className="flex-shrink-0"
                      />

                      {/* Rank */}
                      <span className="w-5 sm:w-6 text-xs text-muted-foreground text-center flex-shrink-0">
                        #{index + 1}
                      </span>
                    </>
                  )}

                  {/* Block icon - Minecraft inventory style */}
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded flex items-center justify-center flex-shrink-0 overflow-hidden">
                    <IsometricBlockIcon blockId={item.blockId} size={48} />
                  </div>


                  {/* Block name */}
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs sm:text-sm font-medium truncate ${gathered.has(item.blockId) ? 'line-through' : ''}`}>
                      {item.displayName}
                    </p>
                    <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
                      {item.blockId}
                    </p>
                  </div>

                  {/* Quantity */}
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs sm:text-sm font-bold">
                      {formatQuantity(item.quantity)}
                    </p>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">
                      {unit === 'shulkers' ? getShulkerInfo(item.quantity) : getStackInfo(item.quantity)}
                    </p>
                  </div>
                </div>
              ))}

              {filteredMaterials.length === 0 && searchTerm && (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  No materials match "{searchTerm}"
                </div>
              )}
            </div>
          </ScrollArea>
        </>
      )}
    </div>
  );
};

export default MaterialList;
