
import React, { useState, useEffect } from 'react';
import { Database, GenericRecord } from '../types';

interface PolStateViewProps {
    db: Database;
    onAdd: () => void;
    onUpdate: (updatedDb: Database) => void;
    onDirectAdd: (defaultValues: GenericRecord) => void;
}

const PolStateView: React.FC<PolStateViewProps> = ({ db, onUpdate }) => {
    // Standard Fiscal Year Months
    const FISCAL_MONTHS = ["July", "August", "September", "October", "November", "December", "January", "February", "March", "April", "May", "June"];
    
    // State for Dynamic Headers
    const [year1Label, setYear1Label] = useState("FY-2024-25");
    const [year2Label, setYear2Label] = useState("FY-2025-26");

    let tot_d24 = 0, tot_p24 = 0, tot_t24 = 0, tot_d25 = 0, tot_p25 = 0, tot_t25 = 0;

    // META record for targets
    const metaRecord = db.pol_state.find(r => r.month === 'META') || { month: 'META' };
    const targetVal = Number(metaRecord.t_24_25 || 0); // Stored in Year 1 Total col slot
    const confDuty = Number(metaRecord.p_24_25 || 0); // Stored in Year 1 Petrol col slot
    const targetReduc = Number(metaRecord.d_24_25 || 0); // Stored in Year 1 Diesel col slot

    // Helper to find existing record or create placeholder
    const getRecord = (month: string) => {
        return db.pol_state.find(r => r.month === month) || { month: month };
    };

    const handleInputChange = (month: string, field: string, value: string) => {
        const newData = [...db.pol_state];
        const existingIndex = newData.findIndex(r => r.month === month);
        
        const val = parseFloat(value) || 0;
        
        let record: GenericRecord;
        if (existingIndex >= 0) {
            record = { ...newData[existingIndex], [field]: val };
        } else {
            record = { month: month, [field]: val };
        }

        // Recalculate Totals for the row if it's not META
        if (month !== 'META') {
            const d1 = field === 'd_24_25' ? val : Number(record.d_24_25 || 0);
            const p1 = field === 'p_24_25' ? val : Number(record.p_24_25 || 0);
            record.t_24_25 = d1 + p1;

            const d2 = field === 'd_25_26' ? val : Number(record.d_25_26 || 0);
            const p2 = field === 'p_25_26' ? val : Number(record.p_25_26 || 0);
            record.t_25_26 = d2 + p2;
        }

        if (existingIndex >= 0) {
            newData[existingIndex] = record;
        } else {
            newData.push(record);
        }
        
        onUpdate({ ...db, pol_state: newData });
    };

    const handleDelete = (month: string) => {
        if (window.confirm(`Clear data for ${month}?`)) {
            const newData = db.pol_state.filter(r => r.month !== month);
            onUpdate({ ...db, pol_state: newData });
        }
    };

    // Calculate School Duty & Private Duty (FY 2024-25 Logic)
    let schoolPetrol = 0, schoolDiesel = 0;
    db.school_duty.forEach(r => {
        const d = new Date(r.date as string);
        if (d >= new Date('2024-07-01') && d <= new Date('2025-06-30')) {
             const pm = db.pol_monthly.find(p => p.reg_no === r.reg);
             const type = pm?.fuel_type || 'Diesel'; // Default to Diesel
             if (type === 'Petrol') schoolPetrol += Number(r.fuel_cons || 0);
             else schoolDiesel += Number(r.fuel_cons || 0);
        }
    });

    let pvtPetrol = 0, pvtDiesel = 0;
    db.private_use.forEach(r => {
        const d = new Date(r.date as string);
        if (d >= new Date('2024-07-01') && d <= new Date('2025-06-30')) {
             const pm = db.pol_monthly.find(p => p.reg_no === r.reg);
             const type = pm?.fuel_type || 'Petrol'; // Default to Petrol
             if (type === 'Petrol') pvtPetrol += Number(r.fuel_cons || 0);
             else pvtDiesel += Number(r.fuel_cons || 0);
        }
    });

    // Sum up totals for table
    FISCAL_MONTHS.forEach(month => {
        const row = getRecord(month);
        tot_d24 += Number(row.d_24_25 || 0);
        tot_p24 += Number(row.p_24_25 || 0);
        tot_t24 += Number(row.t_24_25 || 0);
        tot_d25 += Number(row.d_25_26 || 0);
        tot_p25 += Number(row.p_25_26 || 0);
        tot_t25 += Number(row.t_25_26 || 0);
    });

    const schoolTotal = schoolPetrol + schoolDiesel;
    const pvtTotal = pvtPetrol + pvtDiesel;
    const totalConsumption = tot_t24 - schoolTotal - pvtTotal - confDuty;
    const consumptionOverUnder = targetVal - totalConsumption;

    // Fuel Consumption Row Data
    const fcDiesel = tot_d24 - schoolDiesel - pvtDiesel;
    const fcPetrol = tot_p24 - schoolPetrol - pvtPetrol - confDuty;
    
    return (
        <div id="view-pol-state" className="content-section">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex flex-col">
                <div className="flex justify-between items-center mb-4 no-print shrink-0">
                    <h5 className="text-xl font-bold text-ncp-primary">POL State</h5>
                    <div className="flex gap-4 items-center bg-gray-50 p-2 rounded-lg border border-gray-200">
                        <div className="flex flex-col">
                            <label className="text-[10px] font-bold text-gray-500 uppercase">Comparison Year 1</label>
                            <input 
                                type="text" 
                                value={year1Label} 
                                onChange={(e) => setYear1Label(e.target.value)}
                                className="bg-white border border-gray-300 rounded px-2 py-1 text-xs font-bold w-28 focus:border-ncp-primary outline-none"
                            />
                        </div>
                        <div className="h-8 w-px bg-gray-300"></div>
                        <div className="flex flex-col">
                            <label className="text-[10px] font-bold text-gray-500 uppercase">Comparison Year 2</label>
                            <input 
                                type="text" 
                                value={year2Label} 
                                onChange={(e) => setYear2Label(e.target.value)}
                                className="bg-white border border-gray-300 rounded px-2 py-1 text-xs font-bold w-28 focus:border-ncp-primary outline-none"
                            />
                        </div>
                    </div>
                </div>
                
                <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-inner bg-slate-50/50">
                    <table className="w-full text-xs text-center border-collapse relative">
                        <thead className="bg-white">
                             <tr className="bg-white border-b border-gray-200">
                                <th colSpan={10} className="p-4 text-center">
                                    <div className="text-xl font-bold text-ncp-primary uppercase tracking-wide">POL State</div>
                                    <div className="text-sm font-bold text-slate-600 mt-1">Yearly Comparison</div>
                                </th>
                            </tr>
                            <tr className="bg-gray-100 text-slate-700 uppercase font-bold tracking-wider">
                                <th className="border border-gray-300 p-3 align-middle bg-gray-100 w-12" rowSpan={3}>Sr</th>
                                <th className="border border-gray-300 p-3 align-middle bg-gray-100 w-32" rowSpan={3}>Month</th>
                                <th className="border border-gray-300 p-2 bg-gray-100 border-r-4 border-slate-400" colSpan={3}>{year1Label}</th>
                                <th className="border border-gray-300 p-2 bg-gray-100" colSpan={3}>{year2Label}</th>
                                <th className="border border-gray-300 p-2 action-col bg-gray-100 w-16" rowSpan={3}>Action</th>
                            </tr>
                            <tr className="bg-gray-100 text-slate-600 font-bold tracking-wider">
                                <th className="border border-gray-300 p-2 bg-gray-100">Diesel</th>
                                <th className="border border-gray-300 p-2 bg-gray-100">Petrol</th>
                                <th className="border border-gray-300 p-2 text-slate-800 bg-gray-200 border-r-4 border-slate-400">Total</th>
                                <th className="border border-gray-300 p-2 bg-gray-100">Diesel</th>
                                <th className="border border-gray-300 p-2 bg-gray-100">Petrol</th>
                                <th className="border border-gray-300 p-2 text-slate-800 bg-gray-200">Total</th>
                            </tr>
                            <tr className="bg-gray-100 text-[10px] text-slate-500 font-normal">
                                <th className="border border-gray-300 p-1 bg-gray-100">Qty</th>
                                <th className="border border-gray-300 p-1 bg-gray-100">Qty</th>
                                <th className="border border-gray-300 p-1 bg-gray-200 border-r-4 border-slate-400">Qty</th>
                                <th className="border border-gray-300 p-1 bg-gray-100">Qty</th>
                                <th className="border border-gray-300 p-1 bg-gray-100">Qty</th>
                                <th className="border border-gray-300 p-1 bg-gray-200">Qty</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white">
                            {FISCAL_MONTHS.map((month, index) => {
                                const row = getRecord(month);
                                return (
                                    <tr key={month} className="hover:bg-yellow-50 transition-colors border-b border-gray-100">
                                        <td className="border border-gray-300 p-2 text-slate-500 text-center">{index + 1}</td>
                                        <td className="border border-gray-300 p-2 font-bold text-slate-700 text-left pl-4">{month}</td>
                                        
                                        {/* Year 1 */}
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full h-full p-2 text-center bg-transparent focus:bg-white focus:outline-none text-slate-600" 
                                                value={row.d_24_25 || ''} onChange={e => handleInputChange(month, 'd_24_25', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full h-full p-2 text-center bg-transparent focus:bg-white focus:outline-none text-slate-600" 
                                                value={row.p_24_25 || ''} onChange={e => handleInputChange(month, 'p_24_25', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-2 font-bold text-slate-800 text-center border-r-4 border-slate-400 bg-gray-50">{row.t_24_25 || 0}</td>
                                        
                                        {/* Year 2 */}
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full h-full p-2 text-center bg-transparent focus:bg-white focus:outline-none text-slate-600" 
                                                value={row.d_25_26 || ''} onChange={e => handleInputChange(month, 'd_25_26', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-0">
                                            <input className="w-full h-full p-2 text-center bg-transparent focus:bg-white focus:outline-none text-slate-600" 
                                                value={row.p_25_26 || ''} onChange={e => handleInputChange(month, 'p_25_26', e.target.value)} />
                                        </td>
                                        <td className="border border-gray-300 p-2 font-bold text-ncp-primary text-center bg-blue-50">{row.t_25_26 || 0}</td>
                                        
                                        <td className="border border-gray-300 p-2 border-l border-slate-100 text-center action-col">
                                            <button className="text-gray-300 hover:text-red-500 transition-colors" onClick={() => handleDelete(month)}>
                                                <i className="fas fa-eraser"></i>
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot className="bg-slate-100 text-slate-800 border-t-2 border-slate-300">
                            {/* Original Totals */}
                            <tr className="font-bold border-b-4 border-slate-400">
                                <td colSpan={2} className="border border-gray-300 p-3 text-right uppercase text-xs tracking-wider">Total (Ltrs)</td>
                                <td className="border border-gray-300 p-3 text-center">{tot_d24.toLocaleString()}</td>
                                <td className="border border-gray-300 p-3 text-center">{tot_p24.toLocaleString()}</td>
                                <td className="border border-gray-300 p-3 text-center border-r-4 border-slate-400 bg-gray-200">{tot_t24.toLocaleString()}</td>
                                <td className="border border-gray-300 p-3 text-center">{tot_d25.toLocaleString()}</td>
                                <td className="border border-gray-300 p-3 text-center">{tot_p25.toLocaleString()}</td>
                                <td className="border border-gray-300 p-3 text-center text-ncp-primary bg-blue-100">{tot_t25.toLocaleString()}</td>
                                <td className="border border-gray-300 p-3 action-col"></td>
                            </tr>
                            
                            {/* Deductions & Final Calculation */}
                            <tr className="bg-white">
                                <td colSpan={2} className="border border-gray-300 p-2 text-right font-bold">Target After 10% Reduc</td>
                                <td colSpan={2} className="border border-gray-300 p-2 text-center text-slate-400">-</td>
                                <td className="border border-gray-300 p-2 text-center text-slate-400">-</td>
                                <td colSpan={4} className="border border-gray-300 p-2 bg-gray-50 text-center text-slate-400">-</td>
                            </tr>
                            <tr className="bg-white">
                                <td colSpan={2} className="border border-gray-300 p-2 text-right font-bold">(Less) School Duty</td>
                                <td className="border border-gray-300 p-2 text-center">{schoolDiesel.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 text-center">{schoolPetrol.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 text-center font-bold text-red-500">- {schoolTotal.toLocaleString()}</td>
                                <td colSpan={4} className="border border-gray-300 p-2 bg-gray-50 text-center text-slate-400">-</td>
                            </tr>
                            <tr className="bg-white">
                                <td colSpan={2} className="border border-gray-300 p-2 text-right font-bold">(Less) Private Duty</td>
                                <td className="border border-gray-300 p-2 text-center">{pvtDiesel.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 text-center">{pvtPetrol.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 text-center font-bold text-red-500">- {pvtTotal.toLocaleString()}</td>
                                <td className="border border-gray-300 p-2 text-center">28</td>
                                <td className="border border-gray-300 p-2 text-center">93</td>
                                <td className="border border-gray-300 p-2 text-center">121</td>
                                <td className="border border-gray-300 action-col"></td>
                            </tr>
                            <tr className="bg-white">
                                <td colSpan={2} className="border border-gray-300 p-2 text-right font-bold">(Less) Conf Duty</td>
                                <td colSpan={2} className="border border-gray-300 p-0 text-center">
                                    <input className="w-full h-full p-2 text-center bg-transparent focus:bg-white outline-none" 
                                        placeholder="Enter Conf Duty"
                                        value={confDuty || ''}
                                        onChange={e => handleInputChange('META', 'p_24_25', e.target.value)}
                                    />
                                </td>
                                <td className="border border-gray-300 p-2 text-center font-bold text-red-500">- {confDuty.toLocaleString()}</td>
                                <td colSpan={4} className="border border-gray-300 p-2 bg-gray-50 text-center text-slate-400">-</td>
                            </tr>
                            <tr className="bg-slate-50">
                                <td colSpan={2} className="border border-gray-300 p-2 text-right font-bold uppercase text-slate-700">Total Consumption</td>
                                <td className="border border-gray-300 p-2 text-center font-bold">{ fcDiesel.toLocaleString() }</td>
                                <td className="border border-gray-300 p-2 text-center font-bold">{ fcPetrol.toLocaleString() }</td>
                                <td className="border border-gray-300 p-2 text-center font-bold text-lg text-ncp-primary">{ totalConsumption.toLocaleString() }</td>
                                <td colSpan={4} className="border border-gray-300 p-2 text-center italic text-slate-400">#REF!</td>
                            </tr>
                            
                            {/* Spacer */}
                            <tr className="h-4 bg-white border-none"><td colSpan={9}></td></tr>

                            {/* New Layout Section (Requested) */}
                            <tr className="bg-white border-2 border-slate-800">
                                <td colSpan={2} className="border border-slate-800 p-2 font-bold text-center uppercase">Target</td>
                                <td colSpan={2} className="border border-slate-800 p-2 text-center font-bold bg-gray-100">{year1Label}</td>
                                <td className="border border-slate-800 p-2 text-center font-bold text-lg">
                                    <input className="w-full h-full text-center bg-transparent focus:outline-none font-bold"
                                        placeholder="Target"
                                        value={targetVal || ''}
                                        onChange={e => handleInputChange('META', 't_24_25', e.target.value)}
                                    />
                                </td>
                                <td colSpan={2} className="border border-slate-800 p-2 text-center font-bold bg-gray-100">{year2Label}</td>
                                <td colSpan={2} className="border border-slate-800 bg-white"></td>
                            </tr>
                            <tr className="bg-white border-2 border-slate-800 border-t-0">
                                <td colSpan={2} className="border border-slate-800 p-2 font-bold text-center">Fuel Consumption ({year1Label})</td>
                                <td className="border border-slate-800 p-2 text-center">{fcDiesel.toLocaleString()}</td>
                                <td className="border border-slate-800 p-2 text-center">{fcPetrol.toLocaleString()}</td>
                                <td className="border border-slate-800 p-2 text-center font-bold">{totalConsumption.toLocaleString()}</td>
                                <td colSpan={4} className="border border-slate-800 p-2 text-center font-bold text-lg align-middle bg-slate-50">
                                    Will be worked out
                                </td>
                            </tr>
                            <tr className="bg-white border-2 border-slate-800 border-t-0">
                                <td colSpan={2} className="border border-slate-800 p-2 font-bold text-center">Consumption Over/Under</td>
                                <td colSpan={2} className="border border-slate-800 p-2 bg-gray-50"></td>
                                <td className={`border border-slate-800 p-2 text-center font-bold text-lg ${consumptionOverUnder >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                    {consumptionOverUnder.toLocaleString()}
                                </td>
                                <td colSpan={4} className="border border-slate-800 p-2 bg-gray-50"></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default PolStateView;
