import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabaseUrl, publicAnonKey } from '/utils/supabase/info';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog';

interface Beat {
  id: string;
  name: string;
  pattern: boolean[][];
  tempo: number;
  createdAt: string;
}

interface LoadBeatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoad: (pattern: boolean[][], tempo: number) => void;
  accessToken: string | null;
  cacheInvalidated?: boolean;
  onCacheRefreshed?: () => void;
}

export function LoadBeatModal({ isOpen, onClose, onLoad, accessToken, cacheInvalidated = false, onCacheRefreshed }: LoadBeatModalProps) {
  const [beats, setBeats] = useState<Beat[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [beatToDelete, setBeatToDelete] = useState<Beat | null>(null);
  const [deleting, setDeleting] = useState(false);
  const hasCache = useRef(false);

  const loadBeats = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `${supabaseUrl}/functions/v1/make-server-e44554cb/beats`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'X-Access-Token': accessToken!
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to load beats');
      }

      const fetchedBeats = data.beats || [];
      setBeats(fetchedBeats);
      hasCache.current = true;
      onCacheRefreshed?.();
    } catch (err: any) {
      console.error('Load beats error:', err);
      setError(err.message || 'Failed to load beats');
      toast.error(err.message || 'Failed to load beats');
    } finally {
      setLoading(false);
    }
  }, [accessToken, onCacheRefreshed]);

  useEffect(() => {
    if (isOpen && accessToken && (cacheInvalidated || !hasCache.current)) {
      loadBeats();
    }
  }, [isOpen, accessToken, cacheInvalidated, loadBeats]);

  const handleDeleteClick = (e: React.MouseEvent, beat: Beat) => {
    e.stopPropagation();
    setBeatToDelete(beat);
  };

  const handleDeleteConfirm = async () => {
    if (!beatToDelete || !accessToken) return;

    setDeleting(true);
    try {
      const response = await fetch(
        `${supabaseUrl}/functions/v1/make-server-e44554cb/beats/${beatToDelete.id}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'X-Access-Token': accessToken
          }
        }
      );

      if (!response.ok) {
        throw new Error('Failed to delete beat');
      }

      toast.success('Beat deleted');
      setBeatToDelete(null);
      loadBeats();
    } catch (err: any) {
      console.error('Delete beat error:', err);
      toast.error(err.message || 'Failed to delete beat');
    } finally {
      setDeleting(false);
    }
  };

  const handleLoadBeat = (beat: Beat) => {
    onLoad(beat.pattern, beat.tempo);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
        <div
          className="bg-[#18181b] rounded-[12px] p-[32px] w-[500px] max-h-[600px] border-2 border-[#3f3f47] relative flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            className="absolute top-[16px] right-[16px] text-[#9f9fa9] hover:text-[#f1f5f9] transition-colors"
          >
            <X size={24} />
          </button>

          <h2 className="font-['Inter:Medium',sans-serif] font-medium text-[#f8fafc] text-[24px] mb-[24px]">
            Load Beat
          </h2>

          {loading ? (
            <p className="text-[#9f9fa9] font-['Inter:Medium',sans-serif] font-medium text-[16px]">
              Loading...
            </p>
          ) : error ? (
            <p className="text-red-500 font-['Inter:Medium',sans-serif] font-medium text-[16px]">
              {error}
            </p>
          ) : beats.length === 0 ? (
            <p className="text-[#9f9fa9] font-['Inter:Medium',sans-serif] font-medium text-[16px]">
              No saved beats yet. Create and save your first beat!
            </p>
          ) : (
            <div className="flex flex-col gap-[8px] overflow-y-auto max-h-[400px]">
              {beats.map((beat) => (
                <div
                  key={beat.id}
                  className="bg-[#27272a] border border-[#3f3f47] rounded-[8px] p-[16px] flex items-center justify-between hover:border-[#8200db] transition-colors"
                >
                  <div
                    className="flex-1 cursor-pointer"
                    onClick={() => handleLoadBeat(beat)}
                  >
                    <p className="font-['Inter:Medium',sans-serif] font-medium text-[#f1f5f9] text-[16px]">
                      {beat.name}
                    </p>
                    <p className="font-['Inter:Medium',sans-serif] font-medium text-[#9f9fa9] text-[12px] mt-[4px]">
                      {new Date(beat.createdAt).toLocaleDateString()} • {beat.tempo} BPM
                    </p>
                  </div>
                  <button
                    onClick={(e) => handleDeleteClick(e, beat)}
                    className="text-[#9f9fa9] hover:text-red-500 transition-colors p-[8px]"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <AlertDialog
        open={!!beatToDelete}
        onOpenChange={(open) => !open && !deleting && setBeatToDelete(null)}
      >
        <AlertDialogContent className="bg-[#18181b] border-[#3f3f47]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#f8fafc]">
              Delete beat?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#9f9fa9]">
              {beatToDelete && (
                <>This will permanently delete "{beatToDelete.name}". This action cannot be undone.</>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={deleting}
              className="bg-[#27272a] border-[#3f3f47] text-[#f1f5f9] hover:bg-[#3f3f47]"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDeleteConfirm();
              }}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 text-white border-0"
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
