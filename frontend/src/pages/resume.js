import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { resumeAPI } from '../utils/api';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';

export default function ResumePage() {
  const [resumes, setResumes]     = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress]   = useState(0);
  const [loading, setLoading]     = useState(true);

  const fetchResumes = async () => {
    try {
      const res = await resumeAPI.list();
      setResumes(res.data.resumes);
    } catch {
      toast.error('Failed to load resumes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchResumes(); }, []);

  // Poll processing status
  useEffect(() => {
    const processing = resumes.filter((r) => !r.isProcessed);
    if (!processing.length) return;
    const timer = setTimeout(() => fetchResumes(), 3000);
    return () => clearTimeout(timer);
  }, [resumes]);

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('resume', file);

    setUploading(true);
    setProgress(0);

    try {
      await resumeAPI.upload(formData, setProgress);
      toast.success('Resume uploaded! Processing...');
      fetchResumes();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
    maxFiles: 1,
    disabled: uploading,
  });

  const handleDelete = async (id) => {
    if (!confirm('Delete this resume?')) return;
    try {
      await resumeAPI.delete(id);
      setResumes((prev) => prev.filter((r) => r._id !== id));
      toast.success('Resume deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white">Resumes</h1>
        <p className="text-slate-400 mt-1">Upload a new resume</p>
      </div>

      {/* Upload Zone */}
      <div {...getRootProps()}
        className={clsx(
          'border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all mb-8',
          isDragActive ? 'border-brand-500 bg-brand-600/10' : 'border-surface-border hover:border-brand-600/50 hover:bg-surface-hover',
          uploading && 'pointer-events-none opacity-60'
        )}>
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-brand-600/20 flex items-center justify-center">
            <svg className="w-7 h-7 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          {uploading ? (
            <div className="w-full max-w-xs">
              <p className="text-slate-300 text-sm mb-2">Uploading... {progress}%</p>
              <div className="h-2 bg-surface-border rounded-full overflow-hidden">
                <div className="h-full bg-brand-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : (
            <>
              <p className="text-slate-300 font-medium">
                {isDragActive ? 'Drop your resume here' : 'Drag & drop or click to upload'}
              </p>
              <p className="text-slate-500 text-sm">PDF or DOCX, up to 10MB</p>
            </>
          )}
        </div>
      </div>

      {/* Resumes List */}
      {loading ? (
        <div className="text-center text-slate-500 py-12">Loading...</div>
      ) : resumes.length === 0 ? (
        <div className="text-center text-slate-500 py-12">
          <p className="text-lg">No resumes yet</p>
          <p className="text-sm mt-1">Upload your first resume above</p>
        </div>
      ) : (
        <div className="space-y-3">
          {resumes.map((resume) => (
            <div key={resume._id}
              className="bg-surface-card border border-surface-border rounded-2xl p-5 flex items-center gap-4">
              {/* Icon */}
              <div className="w-11 h-11 rounded-xl bg-red-500/10 flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-200 truncate">{resume.originalName}</p>
                <div className="flex items-center gap-3 mt-1">
                  {resume.isProcessed ? (
                    <span className="text-xs text-green-400 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
                      {resume.parsed?.skillCount || resume.parsed?.skills?.length || 0} skills detected
                    </span>
                  ) : (
                    <span className="text-xs text-amber-400 flex items-center gap-1 animate-pulse">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" />
                      Processing...
                    </span>
                  )}
                  <span className="text-xs text-slate-500">
                    {formatDistanceToNow(new Date(resume.createdAt), { addSuffix: true })}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {resume.isProcessed && (
                  <Link to={`/interview/new?resumeId=${resume._id}`}
                    className="text-xs bg-brand-600/20 text-brand-400 hover:bg-brand-600/30 px-3 py-1.5 rounded-lg transition-colors font-medium">
                    Use for Interview
                  </Link>
                )}
                <button onClick={() => handleDelete(resume._id)}
                  className="text-slate-500 hover:text-red-400 transition-colors p-1.5 rounded-lg hover:bg-red-400/10">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

