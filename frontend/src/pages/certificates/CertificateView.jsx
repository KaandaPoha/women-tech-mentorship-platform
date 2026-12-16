import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { certificateApi } from '../../api/certificate.api';
import { useAuth } from '../../hooks/useAuth';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/formatDate';

const CertificateView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchCertificate = async () => {
      try {
        const res = await certificateApi.getById(id);
        if (res.success) setCertificate(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Certificate not found.');
      } finally {
        setLoading(false);
      }
    };
    fetchCertificate();
  }, [id]);

  const backPath =
    user?.role === 'mentor'
      ? '/mentor/dashboard'
      : user?.role === 'admin'
        ? '/admin/dashboard'
        : '/learner/certificates';

  if (loading) return <Loader fullScreen />;

  if (error || !certificate) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <p className="text-sm font-bold text-slate-800">{error || 'Certificate not found.'}</p>
        <Button variant="outline" size="sm" onClick={() => navigate(backPath)}>
          Back to dashboard
        </Button>
      </div>
    );
  }

  const learnerName = `${certificate.learner?.firstName || ''} ${certificate.learner?.lastName || ''}`.trim();
  const mentorName = `${certificate.mentor?.firstName || ''} ${certificate.mentor?.lastName || ''}`.trim();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <Link to={backPath} className="text-xs font-bold text-brand-600 hover:text-brand-700">
            ← Back
          </Link>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Certificate of Completion</h1>
          <p className="text-xs text-slate-500">
            Certificate ID <span className="font-mono font-bold text-slate-700">{certificate.certificateId}</span>
          </p>
        </div>
        <Button variant="primary" size="md" onClick={() => window.print()}>
          Print / Save as PDF
        </Button>
      </div>

      <article className="certificate-page bg-[#fffdf7] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.08),0_24px_60px_rgba(15,23,42,0.12)]">
        <div className="p-4 sm:p-6">
          <div className="border border-[#d9c9a8] p-6 sm:p-12 relative">
            <div className="absolute inset-2 border border-[#eadfca] pointer-events-none" />

            <div className="relative text-center">
              <div className="flex items-center justify-center gap-3">
                <span className="w-10 h-10 rounded-full bg-brand-600 text-white font-black flex items-center justify-center text-sm">
                  W
                </span>
                <div className="text-left">
                  <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-800">
                    EmpowerHer
                  </p>
                  <p className="text-[9px] uppercase tracking-[0.2em] text-slate-500">
                    Women in Tech Mentorship
                  </p>
                </div>
              </div>

              <p className="mt-10 text-[10px] font-black uppercase tracking-[0.35em] text-brand-700">
                Certificate of Completion
              </p>

              <p className="mt-6 text-xs text-slate-500">This certificate is proudly presented to</p>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 mt-2 leading-tight">
                {learnerName}
              </h2>
              <div className="w-24 h-px bg-[#c9b78f] mx-auto mt-4" />

              <p className="mt-6 text-xs text-slate-500">for successfully completing the mentorship session</p>
              <p className="font-serif text-xl sm:text-2xl font-semibold text-slate-800 mt-1 max-w-2xl mx-auto leading-snug">
                {certificate.sessionTopic}
              </p>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 text-[11px] text-slate-600 max-w-3xl mx-auto">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">Mentor</p>
                  <p className="font-bold text-slate-800 mt-1">{mentorName}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">Session date</p>
                  <p className="font-bold text-slate-800 mt-1">{formatDate(certificate.sessionDate)}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">Duration</p>
                  <p className="font-bold text-slate-800 mt-1">
                    {certificate.hours} hour{certificate.hours === 1 ? '' : 's'}
                  </p>
                </div>
              </div>

              <div className="mt-10 flex flex-col sm:flex-row items-center sm:items-end justify-between gap-6 max-w-3xl mx-auto">
                <div className="text-center">
                  <p className="font-serif italic text-lg text-slate-700">Ada Lovelace</p>
                  <div className="w-36 h-px bg-slate-300 mt-1" />
                  <p className="text-[9px] uppercase tracking-[0.18em] text-slate-500 mt-1">
                    Platform Director
                  </p>
                </div>

                <div className="w-20 h-20 rounded-full border-2 border-brand-600/60 flex items-center justify-center text-center">
                  <div>
                    <p className="text-[8px] font-black uppercase tracking-widest text-brand-700">Verified</p>
                    <p className="text-[7px] text-slate-500 mt-0.5">EmpowerHer</p>
                  </div>
                </div>

                <div className="text-center">
                  <p className="font-mono text-[10px] font-bold text-slate-600">{certificate.certificateId}</p>
                  <div className="w-36 h-px bg-slate-300 mt-1" />
                  <p className="text-[9px] uppercase tracking-[0.18em] text-slate-500 mt-1">
                    Certificate ID
                  </p>
                </div>
              </div>

              <p className="mt-8 text-[9px] text-slate-400">
                Issued on {formatDate(certificate.issuedAt)} · Verify authenticity with the certificate ID.
              </p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
};

export default CertificateView;
