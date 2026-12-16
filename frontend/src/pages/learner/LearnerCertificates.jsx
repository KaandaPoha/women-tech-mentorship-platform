import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { certificateApi } from '../../api/certificate.api';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/formatDate';

const LearnerCertificates = () => {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCertificates = async () => {
      try {
        const res = await certificateApi.getMyCertificates();
        if (res.success) setCertificates(res.data || []);
      } catch (err) {
        console.error('Error fetching certificates:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCertificates();
  }, []);

  if (loading) return <Loader text="Loading your certificates..." />;

  const totalHours = certificates.reduce((sum, c) => sum + (c.hours || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Certificates</h1>
          <p className="text-xs text-slate-500 mt-1">
            Every completed mentorship session earns a verifiable certificate of completion.
          </p>
        </div>
        <Link to="/learner/bookings">
          <Button variant="outline" size="sm">
            My sessions →
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-500">Certificates earned</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{certificates.length}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-500">Mentored hours</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{totalHours}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm col-span-2 sm:col-span-1">
          <p className="text-[11px] font-semibold text-slate-500">Latest issue</p>
          <p className="text-sm font-bold text-slate-900 mt-2">
            {certificates[0] ? formatDate(certificates[0].issuedAt) : '—'}
          </p>
        </div>
      </div>

      {certificates.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
          <div className="text-3xl">🎓</div>
          <h2 className="text-sm font-bold text-slate-800 mt-3">No certificates yet</h2>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Complete a mentorship session and your certificate will be issued automatically.
          </p>
          <Link to="/mentors">
            <Button variant="primary" size="sm" className="mt-4">
              Find a mentor
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {certificates.map((certificate) => (
            <div
              key={certificate._id}
              className="bg-[#fffdf8] rounded-3xl border border-amber-100 shadow-sm p-6 relative overflow-hidden"
            >
              <div className="absolute inset-3 border border-amber-200/70 rounded-2xl pointer-events-none" />
              <div className="relative">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-[0.22em] text-brand-600">
                      Certificate of Completion
                    </p>
                    <h3 className="font-serif text-lg font-bold text-slate-900 mt-1 leading-snug">
                      {certificate.sessionTopic}
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center font-black text-xs border border-brand-100">
                    W
                  </div>
                </div>

                <div className="mt-4 text-[11px] text-slate-600 space-y-1">
                  <p>
                    Awarded to{' '}
                    <span className="font-bold text-slate-900">
                      {certificate.learner?.firstName} {certificate.learner?.lastName}
                    </span>
                  </p>
                  <p>
                    Mentored by{' '}
                    <span className="font-semibold text-slate-800">
                      {certificate.mentor?.firstName} {certificate.mentor?.lastName}
                    </span>
                  </p>
                  <p>
                    {formatDate(certificate.sessionDate)} · {certificate.hours} hour
                    {certificate.hours === 1 ? '' : 's'}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-dashed border-amber-200 flex items-center justify-between gap-3">
                  <span className="text-[10px] font-mono font-bold text-slate-500">
                    {certificate.certificateId}
                  </span>
                  <Link to={`/certificate/${certificate._id}`}>
                    <Button variant="outline" size="sm">
                      View & print
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default LearnerCertificates;
