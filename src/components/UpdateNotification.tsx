import { useState, useEffect } from 'react';
import { X, Download, Sparkles, ExternalLink } from 'lucide-react';
import {
  UpdateInfo,
  checkForUpdates,
  isVersionSkipped,
  skipVersion,
  isUpdateSnoozed,
  snoozeUpdate,
} from '../lib/updateService';

export const UpdateNotification = () => {
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    const runCheck = async () => {
      const info = await checkForUpdates({ force: false });
      if (!active || info.error || !info.hasUpdate) return;
      if (isVersionSkipped(info.latestVersion) || isUpdateSnoozed(info.latestVersion)) return;
      setUpdateInfo(info);
    };

    const timer = setTimeout(runCheck, 3000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const handleSnooze = () => {
    if (updateInfo) {
      snoozeUpdate(updateInfo.latestVersion, 24);
    }
    setDismissed(true);
  };

  const handleSkipVersion = () => {
    if (updateInfo) {
      skipVersion(updateInfo.latestVersion);
    }
    setDismissed(true);
  };

  const handleDownload = () => {
    if (updateInfo?.downloadUrl) {
      window.open(updateInfo.downloadUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleOpenRelease = () => {
    if (updateInfo?.releaseUrl) {
      window.open(updateInfo.releaseUrl, '_blank', 'noopener,noreferrer');
    }
  };

  if (dismissed || !updateInfo?.hasUpdate) {
    return null;
  }

  const firstNoteLine = updateInfo.releaseNotes
    .split('\n')
    .map((line) => line.replace(/^#+\s*/, '').replace(/^[-*]\s*/, '').trim())
    .find(Boolean);

  return (
    <div className="fixed bottom-6 right-6 z-[9999] animate-in slide-in-from-bottom-4 fade-in duration-300">
      <div className="bg-zinc-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-5 max-w-sm">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 bg-zinc-800 border border-white/10 rounded-xl flex items-center justify-center shrink-0">
            <Sparkles size={18} className="text-blue-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-white font-medium text-sm">发现新版本</h3>
              <button
                onClick={handleSnooze}
                className="text-zinc-500 hover:text-white transition-colors p-1 -mr-1"
                title="稍后提醒"
              >
                <X size={16} />
              </button>
            </div>
            <p className="text-zinc-400 text-xs mt-1">
              当前 v{updateInfo.currentVersion}，最新 v{updateInfo.latestVersion}
            </p>
            {firstNoteLine && (
              <p className="text-zinc-500 text-xs mt-2 line-clamp-2">{firstNoteLine}</p>
            )}
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <button
            onClick={handleDownload}
            className="flex-1 px-3 py-2 text-xs bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors flex items-center justify-center gap-1.5"
          >
            <Download size={14} />
            下载更新包
          </button>
          <button
            onClick={handleOpenRelease}
            className="px-3 py-2 text-xs text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors flex items-center justify-center gap-1"
          >
            <ExternalLink size={13} />
            详情
          </button>
        </div>

        <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-white/5 text-[11px] text-zinc-500">
          <button onClick={handleSnooze} className="hover:text-zinc-300 transition-colors">
            明天再提醒
          </button>
          <button onClick={handleSkipVersion} className="hover:text-zinc-300 transition-colors">
            忽略此版本
          </button>
        </div>
      </div>
    </div>
  );
};
