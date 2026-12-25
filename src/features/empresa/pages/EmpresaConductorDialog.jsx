import React, { useEffect, useRef } from 'react';
import { FiCheck, FiExternalLink, FiFileText, FiUser, FiX } from 'react-icons/fi';
import { getR2ImageUrl } from '../../../utils/r2Images';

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

const EmpresaConductorDialog = ({ selection, onClose, onModeChange, draft, setDraft, onSave, saving }) => {
    const dialogRef = useRef(null);
    const isOpen = selection !== null;
    const conductor = selection?.conductor;
    const mode = selection?.mode;
    const name = [conductor?.conductor_nombre || conductor?.nombre, conductor?.conductor_apellido || conductor?.apellido]
        .filter(Boolean).join(' ') || 'Conductor';

    // El diálogo nativo mantiene el foco dentro y lo devuelve al botón que lo abrió.
    useEffect(() => {
        const dialog = dialogRef.current;
        if (isOpen && !dialog.open) dialog.showModal();
        if (!isOpen && dialog.open) dialog.close();
    }, [isOpen]);

    const close = () => {
        if (!saving) onClose();
    };

    return (
        <dialog ref={dialogRef} className="empresa-conductors__dialog"
            aria-labelledby="empresa-conductor-dialog-title"
            onCancel={event => { event.preventDefault(); close(); }}
            onClick={event => { if (event.target === event.currentTarget) close(); }}>
            {conductor && (
                <>
                    <header className="empresa-conductors__dialog-header">
                        <div>
                            <p className="empresa-conductors__dialog-name">{name}</p>
                            <h2 id="empresa-conductor-dialog-title">
                                {mode === 'editar' ? 'Editar datos' : 'Perfil del conductor'}
                            </h2>
                        </div>
                        <button type="button" className="empresa-conductors__icon-button"
                            aria-label="Cerrar ventana" disabled={saving} onClick={close}>
                            <FiX aria-hidden="true" />
                        </button>
                    </header>
                    {mode !== 'editar' && (
                        <div className="empresa-conductors__dialog-tabs" role="group" aria-label="Contenido del perfil">
                            <button type="button" aria-pressed={mode === 'datos'} onClick={() => onModeChange('datos')}>
                                <FiUser aria-hidden="true" /> Datos
                            </button>
                            <button type="button" aria-pressed={mode === 'archivos'} onClick={() => onModeChange('archivos')}>
                                <FiFileText aria-hidden="true" /> Archivos
                            </button>
                        </div>
                    )}
                    <div className="empresa-conductors__dialog-body">
                        {mode === 'datos' && (conductor.datos.length ? (
                            <dl className="empresa-conductors__dialog-data">
                                {conductor.datos.map(([label, value]) => (
                                    <div key={label}>
                                        <dt>{label}</dt><dd>{value}</dd>
                                    </div>
                                ))}
                            </dl>
                        ) : <p className="empresa-conductors__dialog-empty">No hay datos disponibles para consultar.</p>)}
                        {mode === 'archivos' && (conductor.documentos.length ? (
                            <ul className="empresa-conductors__dialog-files">
                                {conductor.documentos.map(([label, url]) => (
                                    <li key={label}>
                                        <a href={getR2ImageUrl(url)} target="_blank" rel="noopener noreferrer">
                                            <FiFileText aria-hidden="true" />
                                            <span>{label}</span>
                                            <FiExternalLink aria-hidden="true" />
                                            <span className="empresa-conductors__sr-only">Abrir en otra pestaña</span>
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        ) : <p className="empresa-conductors__dialog-empty">No hay archivos disponibles para consultar.</p>)}
                        {mode === 'editar' && (
                            <form className="empresa-conductors__edit-form" onSubmit={event => onSave(event, conductor)}>
                                <p>Los cambios requieren una nueva revisión del perfil.</p>
                                <div className="empresa-conductors__edit-fields">
                                    {EDITABLE_FIELDS.map(([field, label, type = 'text']) => (
                                        <label key={field}>
                                            {label}
                                            {type === 'select' ? (
                                                <select className="v-input" value={draft[field] ?? ''}
                                                    onChange={event => setDraft({ ...draft, [field]: event.target.value })}>
                                                    <option value="">Selecciona un tipo</option>
                                                    {['moto', 'mototaxi', 'taxi', 'auto'].map(value => <option key={value} value={value}>{value}</option>)}
                                                </select>
                                            ) : (
                                                <input className="v-input" type={type} value={draft[field] ?? ''}
                                                    onChange={event => setDraft({ ...draft, [field]: event.target.value })} />
                                            )}
                                        </label>
                                    ))}
                                </div>
                                <div className="empresa-conductors__dialog-actions">
                                    <button type="button" className="empresa-conductors__text-button" disabled={saving} onClick={close}>Cancelar</button>
                                    <button type="submit" className="empresa-conductors__text-button empresa-conductors__text-button--primary" disabled={saving}>
                                        <FiCheck aria-hidden="true" /> {saving ? 'Guardando…' : 'Guardar datos'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </>
            )}
        </dialog>
    );
};

export default EmpresaConductorDialog;
