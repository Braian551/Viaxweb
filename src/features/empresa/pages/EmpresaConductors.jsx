import React, { useEffect, useState } from 'react';
import { FiCheck, FiX, FiUsers, FiClock, FiMail, FiRefreshCw } from 'react-icons/fi';
import { useAuth } from '../../auth/context/AuthContext';
import { actualizarDatosConductor, getSolicitudesVinculacion, gestionarSolicitud } from '../services/empresaService';
import PageHeader from '../../shared/components/PageHeader';
import FilterBar from '../../shared/components/FilterBar';
import ProfileAvatar from '../../shared/components/ProfileAvatar';
import StatusBadge from '../../shared/components/StatusBadge';
import EmptyState from '../../shared/components/EmptyState';
import { ShimmerCardGrid } from '../../shared/components/ShimmerLoader';
import { getR2ImageUrl } from '../../../utils/r2Images';

const STATUS_FILTERS = [
    { value: '', label: 'Todas', icon: <FiUsers /> },
    { value: 'pendiente', label: 'Pendientes', icon: <FiClock /> },
    { value: 'aprobada', label: 'Aprobadas', icon: <FiCheck /> },
    { value: 'rechazada', label: 'Rechazadas', icon: <FiX /> },
];

const EDITABLE_FIELDS = [
    ['licencia_conduccion', 'Número de licencia'],
    ['licencia_expedicion', 'Expedición de licencia', 'date'],
    ['licencia_vencimiento', 'Vencimiento de licencia', 'date'],
    ['licencia_categoria', 'Categoría de licencia'],
    ['vehiculo_tipo', 'Tipo de vehículo', 'select'],
    ['vehiculo_marca', 'Marca'],
    ['vehiculo_modelo', 'Modelo'],
    ['vehiculo_anio', 'Año', 'number'],
    ['vehiculo_color', 'Color'],
    ['vehiculo_placa', 'Placa'],
    ['soat_numero', 'Número de SOAT'],
    ['soat_vencimiento', 'Vencimiento de SOAT', 'date'],
    ['tecnomecanica_numero', 'Número de tecnomecánica'],
    ['tecnomecanica_vencimiento', 'Vencimiento de tecnomecánica', 'date'],
    ['tarjeta_propiedad_numero', 'Número de tarjeta de propiedad'],
];

const EmpresaConductors = () => {
    const { user } = useAuth();
    const [solicitudes, setSolicitudes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(null);
    const [filtro, setFiltro] = useState('');
    const [notesByConductor, setNotesByConductor] = useState({});
    const [editing, setEditing] = useState(null);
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

    const saveDriverData = async (event, conductor) => {
        event.preventDefault();
        const changes = Object.fromEntries(Object.entries(draft).filter(
            ([field, value]) => String(value).trim() !== String(conductor.campos_editables[field] ?? '').trim()
        ));
        if (!Object.keys(changes).length) {
            setEditing(null);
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
            setEditing(null);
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
        <div className="v-dashboard">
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
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
                    {filtered.map(s => (
                        <div key={s.id} className="glass-card v-section" style={{ padding: '20px' }}>
                            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: 12 }}>
                                <ProfileAvatar
                                    src={s.conductor_foto || s.foto_perfil}
                                    name={`${s.conductor_nombre || s.nombre || '?'} ${s.conductor_apellido || s.apellido || ''}`}
                                    size={50}
                                    borderRadius={14}
                                    bgColor="#ff9800"
                                />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontWeight: 700, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {s.conductor_nombre || s.nombre} {s.conductor_apellido || s.apellido || ''}
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                        <FiMail size={12} /> {s.conductor_email || s.email || '—'}
                                    </div>
                                </div>
                                <StatusBadge status={s.estado} />
                            </div>

                            {s.esta_vinculado && (editing === s.conductor_id ? (
                                <form onSubmit={(event) => saveDriverData(event, s)} style={{ margin: '12px 0' }}>
                                    <p>Los cambios requieren una nueva revisión del perfil.</p>
                                    <div style={{ display: 'grid', gap: 10 }}>
                                        {EDITABLE_FIELDS.map(([field, label, type = 'text']) => (
                                            <label key={field} style={{ display: 'grid', gap: 4 }}>
                                                {label}
                                                {type === 'select' ? (
                                                    <select className="v-input" value={draft[field] ?? ''} onChange={event => setDraft({ ...draft, [field]: event.target.value })}>
                                                        <option value="">Selecciona un tipo</option>
                                                        {['moto', 'mototaxi', 'taxi', 'auto'].map(value => <option key={value} value={value}>{value}</option>)}
                                                    </select>
                                                ) : (
                                                    <input className="v-input" type={type} value={draft[field] ?? ''} onChange={event => setDraft({ ...draft, [field]: event.target.value })} />
                                                )}
                                            </label>
                                        ))}
                                    </div>
                                    <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                                        <button type="button" className="v-btn v-btn--outline" onClick={() => setEditing(null)}>Cancelar</button>
                                        <button type="submit" className="v-btn v-btn--success" disabled={actionLoading === s.conductor_id}>Guardar datos</button>
                                    </div>
                                </form>
                            ) : (
                                <button className="v-btn v-btn--outline" onClick={() => {
                                    setDraft({ ...s.campos_editables });
                                    setEditing(s.conductor_id);
                                }}>Editar datos</button>
                            ))}

                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
                                Solicitado: {s.fecha_solicitud ? new Date(s.fecha_solicitud).toLocaleDateString() : '—'}
                            </div>

                            {!!(notesByConductor[s.conductor_id] || s.mensaje_conductor) && (
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
                                    <strong>Observación:</strong> {notesByConductor[s.conductor_id] || s.mensaje_conductor}
                                </div>
                            )}

                            <div style={{ fontSize: '0.85rem', margin: '12px 0', color: 'var(--text-secondary)' }}>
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
                                {s.datos.length > 0 && (
                                    <details style={{ marginTop: 8 }}>
                                        <summary>Consultar datos del conductor</summary>
                                        <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                                            {s.datos.map(([label, value]) => (
                                                <React.Fragment key={label}>
                                                    <dt>{label}</dt><dd style={{ margin: 0 }}>{value}</dd>
                                                </React.Fragment>
                                            ))}
                                        </dl>
                                    </details>
                                )}
                                {s.documentos.length > 0 && (
                                    <details style={{ marginTop: 8 }}>
                                        <summary>Consultar archivos</summary>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                                            {s.documentos.map(([label, url]) => (
                                                <a key={label} href={getR2ImageUrl(url)} target="_blank" rel="noreferrer">{label}</a>
                                            ))}
                                        </div>
                                    </details>
                                )}
                            </div>

                            {s.esta_vinculado && s.estado_operativo !== 'aprobado' && !s.es_solicitud_pendiente && (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                    <button className="v-btn v-btn--outline v-btn--danger"
                                        disabled={actionLoading === s.conductor_id}
                                        onClick={() => handleAction(s.conductor_id, 'rechazar_documentos')}>
                                        <FiX size={14} /> Solicitar corrección
                                    </button>
                                    <button className="v-btn v-btn--success"
                                        disabled={!s.perfil_completo || actionLoading === s.conductor_id}
                                        onClick={() => handleAction(s.conductor_id, 'aprobar_documentos')}>
                                        <FiCheck size={14} /> Aprobar documentos
                                    </button>
                                </div>
                            )}

                            {s.estado === 'pendiente' && s.es_solicitud_pendiente && (
                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: 4 }}>
                                    <button
                                        className="v-btn v-btn--outline"
                                        onClick={() => handleEditNote(s.conductor_id, s.mensaje_conductor)}
                                        disabled={actionLoading === s.conductor_id}
                                        style={{ fontSize: '0.8rem', padding: '6px 14px' }}
                                    >
                                        Editar nota
                                    </button>
                                    <button
                                        className="v-btn v-btn--outline v-btn--danger"
                                        onClick={() => handleAction(s.conductor_id, 'rechazar')}
                                        disabled={actionLoading === s.conductor_id}
                                        style={{ fontSize: '0.8rem', padding: '6px 14px' }}
                                    >
                                        <FiX size={14} /> Rechazar
                                    </button>
                                    <button
                                        className="v-btn v-btn--success"
                                        onClick={() => handleAction(s.conductor_id, 'aprobar')}
                                        disabled={!s.perfil_completo || actionLoading === s.conductor_id}
                                        style={{ fontSize: '0.8rem', padding: '6px 14px' }}
                                    >
                                        {actionLoading === s.conductor_id ? <><FiRefreshCw size={14} className="v-spin" /> Procesando...</> : <><FiCheck size={14} /> Aprobar</>}
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default EmpresaConductors;
