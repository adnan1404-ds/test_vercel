
import React, { useState, useMemo } from 'react';
import { Database, GenericRecord } from '../types';
import { SCHEMA } from '../constants';
import Modal from './Modal';

interface SchoolDutyViewProps {
    db: Database;
    onUpdate: (updatedDb: Database) => void;
    onRowUpdate: (index: number, updatedRow: GenericRecord) => void;
    onDirectAdd: (defaultValues: GenericRecord) => void;
}

const SchoolDutyView: React.FC<SchoolDutyViewProps> = ({ db, onUpdate, onRowUpdate, onDirectAdd }) => {
    const [activeTab, setActiveTab] = useState<'log' | 'employees'>('log');
    const [month, setMonth] = useState(new Date().getMonth());
    const [year, setYear] = useState(new Date().getFullYear());
    
    // Modal State
    const [modalConfig, setModalConfig] = useState<{ open: boolean, type: 'duty' | 'employee', editIndex: number, initialData: GenericRecord }>({
        open: false, type: 'duty', editIndex: -1, initialData: {}
    });

    // --- Data Processing ---
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    
    // Filtered Duty Logs
    const filteredLogs = useMemo(() => {
        return (db.school_duty || []).map((r, i) => ({ ...r, originalIndex: i } as GenericRecord & { originalIndex: number }))
            .filter(r => {
                if (!r.date) return false;
                const d = new Date(r.date as string);
                return d.getMonth() === month && d.getFullYear() === year;
            });
    }, [db.school_duty, month, year]);

    // Summary Calculations
    const totalAmount = filteredLogs.reduce((acc, r) => acc + (Number(r.amount) || 0), 0);
    const totalEmployees = (db.school_employees || []).length;
    const totalChildren = (db.school_employees || []).reduce((acc, r) => acc + (Number(r.children_count) || 0), 0);
    const ratePerChild = totalChildren > 0 ? (totalAmount / totalChildren) : 0;

    // --- CRUD Handlers ---

    const handleSave = (data: GenericRecord) => {
        if (modalConfig.type === 'duty') {
            const list = [...(db.school_duty || [])];
            
            // Calculate Fields
            const mIn = Number(data.mtr_in) || 0;
            const mOut = Number(data.mtr_out) || 0;
            const avg = Number(data.veh_avg) || 1;
            const price = Number(data.fuel_price) || 0;
            const ovt = Number(data.dvr_ovt) || 0;

            const kms = Math.max(0, mIn - mOut);
            const cons = kms / avg;
            const amt = (cons * price) + ovt;

            data.kms = kms;
            data.fuel_cons = parseFloat(cons.toFixed(2));
            data.amount = Math.round(amt);

            // Add Day derived from Date
            if (data.date) {
                const d = new Date(data.date as string);
                const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                data.day = days[d.getDay()];
            }

            if (modalConfig.editIndex >= 0) {
                list[modalConfig.editIndex] = data;
            } else {
                list.push(data);
            }
            onUpdate({ ...db, school_duty: list });
        } else {
            const list = [...(db.school_employees || [])];
            if (modalConfig.editIndex >= 0) {
                list[modalConfig.editIndex] = data;
            } else {
                list.push(data);
            }
            onUpdate({ ...db, school_employees: list });
        }
        setModalConfig({ ...modalConfig, open: false });
    };

    const handleInputChange = (originalIndex: number, field: string, value: string) => {
        if (activeTab === 'log') {
            const updatedRow = { ...db.school_duty[originalIndex], [field]: value };
            
            // Recalculate
            const mIn = field === 'mtr_in' ? Number(value) : Number(updatedRow.mtr_in || 0);
            const mOut = field === 'mtr_out' ? Number(value) : Number(updatedRow.mtr_out || 0);
            const avg = field === 'veh_avg' ? Number(value) : Number(updatedRow.veh_avg || 1);
            const price = field === 'fuel_price' ? Number(value) : Number(updatedRow.fuel_price || 0);
            const ovt = field === 'dvr_ovt' ? Number(value) : Number(updatedRow.dvr_ovt || 0);

            const kms = Math.max(0, mIn - mOut);
            const cons = avg > 0 ? kms / avg : 0;
            const amt = (cons * price) + ovt;

            updatedRow.kms = kms;
            updatedRow.fuel_cons = parseFloat(cons.toFixed(2));
            updatedRow.amount = Math.round(amt);

             const list = [...db.school_duty];
             list[originalIndex] = updatedRow;
             onUpdate({ ...db, school_duty: list });
        } else {
            const list = [...db.school_employees];
            list[originalIndex] = { ...list[originalIndex], [field]: value };
            onUpdate({ ...db, school_employees: list });
        }
    };

    const handleDelete = (index: number, type: 'duty' | 'employee') => {
        if (window.confirm("Are you sure?")) {
            if (type === 'duty') {
                const list = [...db.school_duty];
                list.splice(index, 1);
                onUpdate({ ...db, school_duty: list });
            } else {
                const list = [...db.school_employees];
                list.splice(index, 1);
                onUpdate({ ...db, school_employees: list });
            }
        }
    };

    const openModal = (type: 'duty' | 'employee', index: number = -1) => {
        setModalConfig({
            open: true,
            type,
            editIndex: index,
            initialData: index >= 0 ? (type === 'duty' ? db.school_duty[index] : db.school_employees[index]) : {}
        });
    };

    // --- Renderers ---

    const renderSummaryBill = () => {
        // Group employees by Organization
        const orgs = ["NCP", "KRL", "School Facility"];
        
        return (
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mt-6">
                 <div className="text-center mb-6 border-b-2 border-gray-300 pb-2">
                    <h4 className="text-xl font-bold underline uppercase text-ncp-primary">Annex "A" - Private Use of Transport</h4>
                    <h5 className="text-lg font-bold text-slate-600">Bill Distribution - {monthNames[month]} {year}</h5>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="bg-gray-50 p-4 rounded text-center border border-gray-200">
                        <h6 className="text-sm font-bold text-gray-500 uppercase">Total Bill Amount</h6>
                        <p className="text-2xl font-bold text-ncp-primary">Rs {totalAmount.toLocaleString()}</p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded text-center border border-gray-200">
                        <h6 className="text-sm font-bold text-gray-500 uppercase">Total Children</h6>
                        <p className="text-2xl font-bold text-ncp-primary">{totalChildren}</p>
                    </div>
                    <div className="bg-blue-50 p-4 rounded text-center border border-blue-200">
                        <h6 className="text-sm font-bold text-blue-700 uppercase">Rate Per Child</h6>
                        <p className="text-2xl font-bold text-blue-900">Rs {Math.round(ratePerChild).toLocaleString()}</p>
                    </div>
                </div>

                {/* Employee Tables by Org */}
                {orgs.map(org => {
                    const emps = (db.school_employees || []).filter(e => e.org === org);
                    if (emps.length === 0) return null;

                    const orgTotalChildren = emps.reduce((acc, e) => acc + (Number(e.children_count) || 0), 0);
                    const orgTotalAmount = Math.round(orgTotalChildren * ratePerChild);

                    return (
                        <div key={org} className="mb-6">
                            <h5 className="font-bold text-lg mb-2 text-ncp-primary border-b border-gray-300 pb-1">{org} Employees</h5>
                            <table className="w-full text-sm border-collapse border border-gray-300">
                                <thead className="bg-gray-100 font-bold text-slate-700">
                                    <tr>
                                        <th className="border border-gray-300 p-2 text-center">Sr</th>
                                        <th className="border border-gray-300 p-2 text-center">PIN / P No</th>
                                        <th className="border border-gray-300 p-2 text-left">Name</th>
                                        <th className="border border-gray-300 p-2 text-center">Children</th>
                                        <th className="border border-gray-300 p-2 text-right">Amount (Rs)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {emps.map((e, i) => (
                                        <tr key={i} className="hover:bg-slate-50">
                                            <td className="border border-gray-300 p-2 text-center text-slate-500">{i + 1}</td>
                                            <td className="border border-gray-300 p-2 text-center">{e.pin}</td>
                                            <td className="border border-gray-300 p-2">{e.name} <span className="text-xs text-gray-500">({e.designation})</span></td>
                                            <td className="border border-gray-300 p-2 text-center">{e.children_count}</td>
                                            <td className="border border-gray-300 p-2 text-right font-medium">{Math.round((Number(e.children_count) || 0) * ratePerChild).toLocaleString()}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot className="bg-slate-50 font-bold border-t border-gray-300">
                                    <tr>
                                        <td colSpan={3} className="border border-gray-300 p-2 text-right">Total</td>
                                        <td className="border border-gray-300 p-2 text-center">{orgTotalChildren}</td>
                                        <td className="border border-gray-300 p-2 text-right">{orgTotalAmount.toLocaleString()}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    );
                })}

                <div className="text-right font-bold text-lg border-t-2 border-gray-300 pt-3 text-ncp-primary">
                    Grand Total: Rs {totalAmount.toLocaleString()}
                </div>
            </div>
        );
    };

    return (
        <div id="view-school-duty" className="content-section">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex flex-col">
                {/* Header Controls */}
                <div className="flex flex-wrap justify-between items-end mb-6 no-print gap-4 shrink-0">
                    <div className="flex gap-2 bg-gray-100 p-1 rounded-lg border border-gray-200">
                        <button 
                            className={`px-4 py-2 rounded-md transition font-medium ${activeTab === 'log' ? 'bg-white text-ncp-primary shadow-sm font-bold' : 'text-slate-500 hover:text-slate-700'}`}
                            onClick={() => setActiveTab('log')}
                        >
                            Daily Log & Bill
                        </button>
                        <button 
                            className={`px-4 py-2 rounded-md transition font-medium ${activeTab === 'employees' ? 'bg-white text-ncp-primary shadow-sm font-bold' : 'text-slate-500 hover:text-slate-700'}`}
                            onClick={() => setActiveTab('employees')}
                        >
                            Registered Employees
                        </button>
                    </div>

                    {activeTab === 'log' && (
                        <div className="flex items-center gap-2">
                             <select 
                                className="border border-gray-300 rounded px-3 py-2 bg-white text-sm focus:outline-none focus:border-ncp-primary"
                                value={month}
                                onChange={(e) => setMonth(parseInt(e.target.value))}
                            >
                                {monthNames.map((m, i) => <option key={i} value={i}>{m}</option>)}
                            </select>
                            <input 
                                type="number" 
                                className="border border-gray-300 rounded px-3 py-2 w-24 bg-white text-sm focus:outline-none focus:border-ncp-primary"
                                value={year}
                                onChange={(e) => setYear(parseInt(e.target.value))}
                            />
                        </div>
                    )}
                </div>

                {/* Content */}
                {activeTab === 'log' ? (
                    <>
                        <div className="flex justify-between items-center mb-4 pb-2 shrink-0 no-print">
                            <h5 className="font-bold text-ncp-primary text-lg">Daily Trip Logs</h5>
                            <button className="bg-ncp-primary text-white py-2 px-4 rounded hover:bg-ncp-dark text-sm transition shadow-sm" onClick={() => openModal('duty')}>
                                <i className="fas fa-plus me-1"></i> Add Trip
                            </button>
                        </div>

                        <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-inner bg-slate-50/50">
                            <table className="w-full text-xs text-center border-collapse relative">
                                <thead className="bg-white">
                                    <tr className="bg-white border-b border-gray-200">
                                        <th colSpan={13} className="p-4 text-center">
                                            <div className="text-xl font-bold text-ncp-primary uppercase tracking-wide">Private Use (School Duty)</div>
                                            <div className="text-sm font-bold text-slate-600 mt-1">Daily Logs - {monthNames[month]} {year}</div>
                                        </th>
                                    </tr>
                                    <tr className="bg-gray-100 font-bold text-slate-700 uppercase tracking-wider">
                                        <th className="border border-gray-300 p-2 w-10 bg-gray-100">Sr</th>
                                        <th className="border border-gray-300 p-2 bg-gray-100">Date</th>
                                        <th className="border border-gray-300 p-2 bg-gray-100">Day</th>
                                        <th className="border border-gray-300 p-2 bg-gray-100">Reg No</th>
                                        <th className="border border-gray-300 p-2 bg-gray-100">Mtr Out</th>
                                        <th className="border border-gray-300 p-2 bg-gray-100">Mtr In</th>
                                        <th className="border border-gray-300 p-2 bg-gray-100">KMs</th>
                                        <th className="border border-gray-300 p-2 bg-gray-100">Avg</th>
                                        <th className="border border-gray-300 p-2 bg-gray-100">Fuel Cons</th>
                                        <th className="border border-gray-300 p-2 bg-gray-100">Price</th>
                                        <th className="border border-gray-300 p-2 bg-gray-100">Dvr Ovt</th>
                                        <th className="border border-gray-300 p-2 bg-blue-50">Amount</th>
                                        <th className="border border-gray-300 p-2 no-print action-col bg-gray-100">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white">
                                    {filteredLogs.length === 0 ? (
                                        <tr><td colSpan={13} className="p-8 text-slate-400 italic text-center">No trips recorded for this month.</td></tr>
                                    ) : (
                                        filteredLogs.map((r, i) => (
                                            <tr key={i} className="hover:bg-yellow-50 transition-colors">
                                                <td className="border border-gray-300 p-2 text-slate-500">{i + 1}</td>
                                                <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.date} onChange={e => handleInputChange(r.originalIndex, 'date', e.target.value)} /></td>
                                                <td className="border border-gray-300 p-2 text-slate-600">{r.day}</td>
                                                <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center font-bold text-slate-700" value={r.reg} onChange={e => handleInputChange(r.originalIndex, 'reg', e.target.value)} /></td>
                                                <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.mtr_out} onChange={e => handleInputChange(r.originalIndex, 'mtr_out', e.target.value)} /></td>
                                                <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.mtr_in} onChange={e => handleInputChange(r.originalIndex, 'mtr_in', e.target.value)} /></td>
                                                <td className="border border-gray-300 p-2 font-bold text-blue-600">{r.kms}</td>
                                                <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.veh_avg} onChange={e => handleInputChange(r.originalIndex, 'veh_avg', e.target.value)} /></td>
                                                <td className="border border-gray-300 p-2 text-amber-600 font-medium">{r.fuel_cons}</td>
                                                <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.fuel_price} onChange={e => handleInputChange(r.originalIndex, 'fuel_price', e.target.value)} /></td>
                                                <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.dvr_ovt} onChange={e => handleInputChange(r.originalIndex, 'dvr_ovt', e.target.value)} /></td>
                                                <td className="border border-gray-300 p-2 font-bold bg-green-50 text-green-700">{Number(r.amount).toLocaleString()}</td>
                                                <td className="border border-gray-300 p-2 no-print action-col">
                                                    <button className="text-red-600" onClick={() => handleDelete(r.originalIndex, 'duty')}><i className="fas fa-trash"></i></button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                    <tr className="bg-gray-50/50 hover:bg-blue-50 transition cursor-pointer group no-print">
                                        <td colSpan={13} className="p-0 text-center border-t border-dashed border-gray-300">
                                            <button 
                                                className="w-full py-2 text-blue-600 font-bold hover:text-blue-800 focus:outline-none flex items-center justify-center gap-2"
                                                onClick={() => onDirectAdd({ date: `${year}-${String(month + 1).padStart(2, '0')}-01` })}
                                            >
                                                <i className="fas fa-plus-circle"></i> Add Trip Log
                                            </button>
                                        </td>
                                    </tr>
                                </tbody>
                                <tfoot className="bg-slate-100 font-bold border-t-2 border-gray-300 shadow-[0_-2px_10px_rgba(0,0,0,0.1)]">
                                    <tr>
                                        <td colSpan={11} className="border border-gray-300 p-3 text-right text-slate-600 uppercase">Total Amount</td>
                                        <td className="border border-gray-300 p-3 text-center text-ncp-primary text-lg">{totalAmount.toLocaleString()}</td>
                                        <td className="border border-gray-300 p-3 no-print action-col"></td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>

                        {/* Bill Generation */}
                        {renderSummaryBill()}

                        <div className="text-center mt-6 no-print">
                            <button className="bg-ncp-gold text-ncp-primary font-bold py-2 px-6 rounded hover:bg-yellow-400" onClick={() => window.print()}>
                                <i className="fas fa-print me-2"></i> Print Bill Report
                            </button>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="flex justify-between items-center mb-4 border-b border-gray-200 pb-2 shrink-0">
                            <h5 className="font-bold text-ncp-primary">Registered Employees for School Bus</h5>
                            <button className="bg-ncp-primary text-white py-2 px-4 rounded hover:bg-ncp-dark text-sm transition shadow-sm" onClick={() => openModal('employee')}>
                                <i className="fas fa-plus me-1"></i> Add Employee
                            </button>
                        </div>
                        <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-sm bg-white">
                            <table className="w-full text-sm text-left border-collapse relative">
                                <thead className="bg-gray-100 uppercase text-xs font-bold text-slate-600 sticky top-0 z-20 shadow-sm">
                                    <tr>
                                        <th className="p-3 border-b border-gray-300 w-12 text-center">Sr</th>
                                        <th className="p-3 border-b border-gray-300 text-center">PIN / Emp No</th>
                                        <th className="p-3 border-b border-gray-300">Name</th>
                                        <th className="p-3 border-b border-gray-300">Designation</th>
                                        <th className="p-3 border-b border-gray-300">Organization</th>
                                        <th className="p-3 border-b border-gray-300 text-center">Children</th>
                                        <th className="p-3 border-b border-gray-300 text-center action-col">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {(db.school_employees || []).length === 0 ? (
                                        <tr><td colSpan={7} className="p-6 text-center text-slate-400 italic">No employees registered.</td></tr>
                                    ) : (
                                        db.school_employees.map((e, i) => (
                                            <tr key={i} className="hover:bg-slate-50 border-b border-gray-100 transition-colors">
                                                <td className="p-2 text-center text-slate-500">{i + 1}</td>
                                                <td className="p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={e.pin} onChange={ev => handleInputChange(i, 'pin', ev.target.value)} /></td>
                                                <td className="p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none" value={e.name} onChange={ev => handleInputChange(i, 'name', ev.target.value)} /></td>
                                                <td className="p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none" value={e.designation} onChange={ev => handleInputChange(i, 'designation', ev.target.value)} /></td>
                                                <td className="p-0">
                                                    <select className="w-full p-2 bg-transparent focus:bg-white outline-none" value={e.org} onChange={ev => handleInputChange(i, 'org', ev.target.value)}>
                                                        <option value="NCP">NCP</option>
                                                        <option value="KRL">KRL</option>
                                                        <option value="School Facility">School Facility</option>
                                                    </select>
                                                </td>
                                                <td className="p-0"><input type="number" className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={e.children_count} onChange={ev => handleInputChange(i, 'children_count', ev.target.value)} /></td>
                                                <td className="p-2 text-center action-col">
                                                    <button className="text-red-600 hover:text-red-800" onClick={() => handleDelete(i, 'employee')}><i className="fas fa-trash"></i></button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                    <tr className="bg-gray-50/50 hover:bg-blue-50 transition cursor-pointer group no-print">
                                        <td colSpan={7} className="p-0 text-center border-t border-dashed border-gray-300">
                                            <button 
                                                className="w-full py-2 text-blue-600 font-bold hover:text-blue-800 focus:outline-none flex items-center justify-center gap-2"
                                                onClick={() => onDirectAdd({})}
                                            >
                                                <i className="fas fa-plus-circle"></i> Register New Employee
                                            </button>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            {/* Modal */}
            <Modal 
                isOpen={modalConfig.open}
                onClose={() => setModalConfig({ ...modalConfig, open: false })}
                title={modalConfig.type === 'duty' ? (modalConfig.editIndex >= 0 ? "Edit Trip" : "Add Trip Log") : (modalConfig.editIndex >= 0 ? "Edit Employee" : "Register Employee")}
                fields={modalConfig.type === 'duty' ? SCHEMA.school_duty.fields.filter(f => !['kms', 'fuel_cons', 'amount', 'sr'].includes(f.name)) : SCHEMA.school_employees.fields.filter(f => f.name !== 'sr')}
                initialData={modalConfig.initialData}
                onSave={handleSave}
            />
        </div>
    );
};

export default SchoolDutyView;
