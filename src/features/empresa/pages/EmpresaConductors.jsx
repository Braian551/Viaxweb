import React, { useEffect, useState } from 'react';
import { FiCheck, FiX, FiUsers, FiClock, FiMail, FiRefreshCw, FiEdit2, FiFileText, FiUser, FiRotateCcw, FiMessageSquare } from 'react-icons/fi';
import './EmpresaConductors.css';
import EmpresaConductorDialog from './EmpresaConductorDialog';
import { useAuth } from '../../auth/context/AuthContext';
import { actualizarDatosConductor, getSolicitudesVinculacion, gestionarSolicitud } from '../services/empresaService';
import PageHeader from '../../shared/components/PageHeader';
import FilterBar from '../../shared/components/FilterBar';
import ProfileAvatar from '../../shared/components/ProfileAvatar';
import StatusBadge from '../../shared/components/StatusBadge';
import EmptyState from '../../shared/components/EmptyState';
import { ShimmerCardGrid } from '../../shared/components/ShimmerLoader';

const STATUS_FILTERS = [
    { value: '', label: 'Todas', icon: <FiUsers /> },
    { value: 'pendiente', label: 'Pendientes', icon: <FiClock /> },
    { value: 'aprobada', label: 'Aprobadas', icon: <FiCheck /> },
    { value: 'rechazada', label: 'Rechazadas', icon: <FiX /> },
];

const EmpresaConductors = () => {
    const { user } = useAuth();
    const [solicitudes, setSolicitudes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(null);
    const [filtro, setFiltro] = useState('');
    const [notesByConductor, setNotesByConductor] = useState({});
    const [dialog, setDialog] = useState(null);
    const [draft, setDraft] = useState({});

    const empresaId = user?.empresa_id || user?.id;

    const fetchData = async () => {
        setLoading(true);
        const res = await getSolicitudesVinculacion(empresaId);
        if (res.success) setSolicitudes(res.data?.solicitudes || res.solicitudes || []);
        setLoading(false);
    };

    useEffect(() => { if (user) fetchData(); }, [user]);

    const handleAction = async (conductorId, accion) => {
        const confirmMsg = accion === 'aprobar_documentos'
            ? '¿Confirmas que revisaste y aprobaste los documentos?'
            : accion === 'aprobar' ? '¿Aprobar esta solicitud y sus documentos?' : '¿Rechazar esta solicitud?';
        let note = (notesByConductor[conductorId] || '').trim();
        if (accion === 'rechazar_documentos' || accion === 'rechazar') {
            const reason = window.prompt('Indica qué datos o documentos debe corregir el conductor.');
            if (!reason?.trim()) return;
            note = reason.trim();
        } else if (!window.confirm(confirmMsg)) return;
        setActionLoading(conductorId);
        const res = await gestionarSolicitud(empresaId, conductorId, accion, note, user?.id);
        alert(res.message || (res.success ? 'Acción realizada' : 'Error'));
        if (res.success) fetchData();
        setActionLoading(null);
    };

    const handleEditNote = (conductorId, currentNote = '') => {
        const updated = window.prompt('Editar observación para esta solicitud:', notesByConductor[conductorId] ?? currentNote ?? '');
        if (updated === null) return;
        setNotesByConductor((prev) => ({ ...prev, [conductorId]: updated }));
    };

    const openDialog = (conductor, mode) => {
        if (mode === 'editar') setDraft({ ...conductor.campos_editables });
        setDialog({ conductor, mode });
    };

    const saveDriverData = async (event, conductor) => {
        event.preventDefault();
        const changes = Object.fromEntries(Object.entries(draft).filter(
            ([field, value]) => String(value).trim() !== String(conductor.campos_editables[field] ?? '').trim()
        ));
        if (!Object.keys(changes).length) {
            setDialog(null);
            return;
        }
        if (Object.values(changes).some(value => !String(value).trim())) {
            alert('Completa los campos que deseas actualizar.');
            return;
        }
        setActionLoading(conductor.conductor_id);
        const res = await actualizarDatosConductor(empresaId, conductor.conductor_id, changes);
        alert(res.message || (res.success ? 'Datos actualizados' : 'No se pudieron guardar los datos'));
        if (res.success) {
            setDialog(null);
            await fetchData();
        }
        setActionLoading(null);
    };

    const filtered = filtro ? solicitudes.filter(s => s.estado === filtro) : solicitudes;
    const pendientes = solicitudes.filter(s => s.estado === 'pendiente').length;

    const filtersWithCounts = STATUS_FILTERS.map(f => ({
        ...f,
        count: f.value === '' ? solicitudes.length : solicitudes.filter(s => s.estado === f.value).length,
    }));

    return (
        <div className="v-dashboard empresa-conductors">
            <PageHeader
                title="Conductores"
                subtitle="Gestión de solicitudes de vinculación"
                actions={
                    pendientes > 0 ? (
                        <span className="v-status-badge" style={{ background: 'rgba(255,152,0,0.12)', color: '#ff9800', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 10, fontWeight: 700, fontSize: '0.85rem' }}>
                            <FiClock /> {pendientes} pendiente{pendientes > 1 ? 's' : ''}
                        </span>
                    ) : null
                }
            />

            <FilterBar filters={filtersWithCounts} activeValue={filtro} onChange={setFiltro} />

            {loading ? (
                <ShimmerCardGrid count={4} />
            ) : filtered.length === 0 ? (
                <EmptyState icon={<FiUsers />} title="Sin solicitudes" description="No hay solicitudes con este filtro." />
            ) : (
                <div className="empresa-conductors__grid">
                    {filtered.map(s => (
                        <div key={s.id} className="glass-card v-section empresa-conductors__card">
                            <div className="empresa-conductors__header">
                                <ProfileAvatar
                                    src={s.conductor_foto || s.foto_perfil}
                                    name={`${s.conductor_nombre || s.nombre || '?'} ${s.conductor_apellido || s.apellido || ''}`}
                                    size={50}
                                    borderRadius={14}
                                    bgColor="#ff9800"
                                />
                                <div className="empresa-conductors__identity">
                                    <div className="empresa-conductors__name" title={`${s.conductor_nombre || s.nombre} ${s.conductor_apellido || s.apellido || ''}`}>
                                        {s.conductor_nombre || s.nombre} {s.conductor_apellido || s.apellido || ''}
                                    </div>
                                    <div className="empresa-conductors__email" title={s.conductor_email || s.email || '—'}>
                                        <FiMail size={14} aria-hidden="true" />
                                        <span>{s.conductor_email || s.email || '—'}</span>
                                    </div>
                                </div>
                                <div className="empresa-conductors__status" data-status={s.estado}>
                                    <StatusBadge status={s.estado} style={{ background: 'var(--status-bg)', color: 'var(--status-color)' }} />
                                </div>
                            </div>

                            <div className="empresa-conductors__meta">
                                Solicitado: {s.fecha_solicitud ? new Date(s.fecha_solicitud).toLocaleDateString() : '—'}
                            </div>

                            {!!(notesByConductor[s.conductor_id] || s.mensaje_conductor) && (
                                <div className="empresa-conductors__meta">
                                    <strong>Observación:</strong> {notesByConductor[s.conductor_id] || s.mensaje_conductor}
                                </div>
                            )}

                            <div className="empresa-conductors__verification">
                                <strong>Verificación de documentos</strong>
                                <div>{{
                                    incompleto: 'Datos o documentos incompletos',
                                    pendiente: 'Pendiente de revisión',
                                    en_revision: 'En revisión',
                                    aprobado: 'Aprobada',
                                    rechazado: 'Rechazada',
                                }[s.estado_operativo] || 'Pendiente de revisión'}</div>
                                {s.faltantes.length > 0 && <div><strong>Faltan:</strong> {s.faltantes.join(', ')}</div>}
                                {s.vencidos.length > 0 && <div><strong>Vencidos:</strong> {s.vencidos.join(', ')}</div>}
                                {s.motivo_rechazo && s.estado_operativo !== 'aprobado' && <div><strong>Motivo:</strong> {s.motivo_rechazo}</div>}
                            </div>

                            {!s.perfil_completo && (
                                (s.esta_vinculado && s.estado_operativo !== 'aprobado' && !s.es_solicitud_pendiente) ||
                                (s.estado === 'pendiente' && s.es_solicitud_pendiente)
                            ) && (
                                <p className="empresa-conductors__hint">Completa los datos y documentos antes de aprobar.</p>
                            )}

                            <div className="empresa-conductors__actions" role="group" aria-label="Acciones del conductor">
                                <div className="empresa-conductors__action-group">
                                    <button type="button" className="empresa-conductors__icon-button" aria-label="Consultar datos del conductor"
                                        onClick={() => openDialog(s, 'datos')}>
                                        <FiUser aria-hidden="true" />
                                    </button>
                                    <button type="button" className="empresa-conductors__icon-button" aria-label="Consultar archivos"
                                        onClick={() => openDialog(s, 'archivos')}>
                                        <FiFileText aria-hidden="true" />
                                    </button>
                                </div>
                                <div className="empresa-conductors__action-group empresa-conductors__action-group--decisions">
                                    {s.esta_vinculado && (
                                        <button type="button" className="empresa-conductors__icon-button" aria-label="Editar datos"
                                            onClick={() => openDialog(s, 'editar')}>
                                            <FiEdit2 aria-hidden="true" />
                                        </button>
                                    )}
                                    {s.estado === 'pendiente' && s.es_solicitud_pendiente && (
                                        <button type="button" className="empresa-conductors__icon-button" aria-label="Editar nota"
                                            onClick={() => handleEditNote(s.conductor_id, s.mensaje_conductor)}
                                            disabled={actionLoading === s.conductor_id}>
                                            <FiMessageSquare aria-hidden="true" />
                                        </button>
                                    )}
                                    {s.esta_vinculado && s.estado_operativo !== 'aprobado' && !s.es_solicitud_pendiente && (
                                        <>
                                            <button type="button" className="empresa-conductors__icon-button empresa-conductors__icon-button--danger" aria-label="Solicitar corrección"
                                                disabled={actionLoading === s.conductor_id}
                                                onClick={() => handleAction(s.conductor_id, 'rechazar_documentos')}>
                                                <FiRotateCcw aria-hidden="true" />
                                            </button>
                                            <button type="button" className="empresa-conductors__icon-button empresa-conductors__icon-button--primary"
                                                aria-label="Aprobar documentos"
                                                disabled={!s.perfil_completo || actionLoading === s.conductor_id}
                                                onClick={() => handleAction(s.conductor_id, 'aprobar_documentos')}>
                                                {actionLoading === s.conductor_id
                                                    ? <FiRefreshCw className="v-spin" aria-hidden="true" />
                                                    : <FiCheck aria-hidden="true" />}
                                            </button>
                                        </>
                                    )}
                                    {s.estado === 'pendiente' && s.es_solicitud_pendiente && (
                                        <>
                                            <button type="button" className="empresa-conductors__icon-button empresa-conductors__icon-button--danger" aria-label="Rechazar solicitud"
                                                disabled={actionLoading === s.conductor_id}
                                                onClick={() => handleAction(s.conductor_id, 'rechazar')}>
                                                <FiX aria-hidden="true" />
                                            </button>
                                            <button type="button" className="empresa-conductors__icon-button empresa-conductors__icon-button--primary"
                                                aria-label="Aprobar solicitud"
                                                disabled={!s.perfil_completo || actionLoading === s.conductor_id}
                                                onClick={() => handleAction(s.conductor_id, 'aprobar')}>
                                                {actionLoading === s.conductor_id
                                                    ? <FiRefreshCw className="v-spin" aria-hidden="true" />
                                                    : <FiCheck aria-hidden="true" />}
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
            <EmpresaConductorDialog
                selection={dialog}
                onClose={() => setDialog(null)}
                onModeChange={mode => setDialog(current => current && { ...current, mode })}
                draft={draft}
                setDraft={setDraft}
                onSave={saveDriverData}
                saving={dialog !== null && actionLoading === dialog.conductor.conductor_id}
            />
        </div>
    );
};

export default EmpresaConductors;
