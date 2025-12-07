
import React from 'react';
import { Database, GenericRecord } from '../types';

interface BudgetViewProps {
    db: Database;
    onAdd: () => void;
    onUpdate: (updatedDb: Database) => void;
    onDirectAdd: (defaultValues: GenericRecord) => void;
}

const BudgetView: React.FC<BudgetViewProps> = ({ db, onAdd, onUpdate, onDirectAdd }) => {
    const categories = ["Entitled Vehicles", "Shift Vehicles", "General Duty Vehicles", "Auctioned Vehicles"];
    let grandTotalRM = 0;
    let grandTotalExp = 0;
    let grandTotalBal = 0;

    const handleInputChange = (index: number, field: string, value: string) => {
        const newData = [...db.budget];
        newData[index] = { ...newData[index], [field]: parseFloat(value) || 0 };
        onUpdate({ ...db, budget: newData });
    };

    const handleDelete = (index: number) => {
        if(window.confirm("Are you sure?")) {
            const newData = [...db.budget];
            newData.splice(index, 1);
            onUpdate({ ...db, budget: newData });
        }
    }

    const renderCategory = (cat: string) => {
        const records = db.budget.map((r, i) => ({ ...r, originalIndex: i } as GenericRecord & { originalIndex: number })).filter(r => r.category === cat);
        let catTotalRM = 0;
        let catTotalExp = 0;
        let catTotalBal = 0;

        const rows = records.map((r, i) => {
            const oilRate = Number(r.oil_rate || 0);
            const oilCount = Number(r.oil_count || 0);
            const oilTotal = oilRate * oilCount;
            
            const tyres = Number(r.spare_tyres || 0);
            const susp = Number(r.spare_susp || 0);
            const leather = Number(r.spare_leather || 0);
            const engine = Number(r.spare_engine || 0);
            const cosmetics = Number(r.spare_cosmetics || 0);
            const misc = Number(r.spare_misc || 0);
            const spareTotal = tyres + susp + leather + engine + cosmetics + misc;

            const totalRM = oilTotal + spareTotal;
            const exp = Number(r.exp_upto || 0);
            const bal = totalRM - exp;

            catTotalRM += totalRM;
            catTotalExp += exp;
            catTotalBal += bal;

            return (
                <tr key={i} className="hover:bg-yellow-50 text-center transition-colors border-b border-gray-100 group">
                    <td className="border border-gray-300 p-2 text-slate-500">{i + 1}</td>
                    <td className="border border-gray-300 p-2 font-medium text-slate-700 whitespace-nowrap">{r.reg_no}</td>
                    <td className="border border-gray-300 p-2 text-slate-600 whitespace-nowrap">{r.make_type}</td>
                    <td className="border border-gray-300 p-0">
                        <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-right" value={r.oil_rate || ''} onChange={e => handleInputChange(r.originalIndex, 'oil_rate', e.target.value)} />
                    </td>
                    <td className="border border-gray-300 p-0">
                        <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.oil_count || ''} onChange={e => handleInputChange(r.originalIndex, 'oil_count', e.target.value)} />
                    </td>
                    <td className="border border-gray-300 p-2 font-bold text-right text-slate-700">{oilTotal.toLocaleString()}</td>
                    <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.spare_tyres || ''} onChange={e => handleInputChange(r.originalIndex, 'spare_tyres', e.target.value)} /></td>
                    <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.spare_susp || ''} onChange={e => handleInputChange(r.originalIndex, 'spare_susp', e.target.value)} /></td>
                    <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.spare_leather || ''} onChange={e => handleInputChange(r.originalIndex, 'spare_leather', e.target.value)} /></td>
                    <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.spare_engine || ''} onChange={e => handleInputChange(r.originalIndex, 'spare_engine', e.target.value)} /></td>
                    <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.spare_cosmetics || ''} onChange={e => handleInputChange(r.originalIndex, 'spare_cosmetics', e.target.value)} /></td>
                    <td className="border border-gray-300 p-0"><input className="w-full p-2 bg-transparent focus:bg-white outline-none text-center" value={r.spare_misc || ''} onChange={e => handleInputChange(r.originalIndex, 'spare_misc', e.target.value)} /></td>
                    <td className="border border-gray-300 p-2 text-right text-slate-700">{spareTotal > 0 ? spareTotal.toLocaleString() : '-'}</td>
                    <td className="border border-gray-300 p-2 font-bold text-right text-blue-600">{totalRM.toLocaleString()}</td>
                    <td className="border border-gray-300 p-0">
                         <input className="w-full p-2 bg-transparent focus:bg-white outline-none text-right" value={r.exp_upto || ''} onChange={e => handleInputChange(r.originalIndex, 'exp_upto', e.target.value)} />
                    </td>
                    <td className={`border border-gray-300 p-2 font-bold text-right ${bal < 0 ? 'text-red-500' : 'text-green-600'}`}>{bal.toLocaleString()}</td>
                    <td className="border border-gray-300 p-0 border-l border-slate-100 text-center action-col">
                        <button className="text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition" onClick={() => handleDelete(r.originalIndex)}><i className="fas fa-trash"></i></button>
                    </td>
                </tr>
            );
        });

        if (cat !== "Auctioned Vehicles") {
            grandTotalRM += catTotalRM;
            grandTotalExp += catTotalExp;
            grandTotalBal += catTotalBal;
        }

        return (
            <React.Fragment key={cat}>
                <tr className="bg-slate-50 border-b border-gray-300">
                    <td colSpan={17} className="px-3 py-2 font-bold uppercase text-left text-slate-700 text-xs tracking-wider">
                        {cat}
                    </td>
                    <td className="bg-slate-50 border-b border-gray-300 action-col"></td>
                </tr>
                {rows.length > 0 ? rows : (
                    <tr><td colSpan={18} className="text-center p-4 italic text-slate-400 border border-gray-300 border-t-0">No vehicles in this category</td></tr>
                )}
                {rows.length > 0 && (
                    <tr className="bg-white font-bold border-t border-gray-300 text-slate-800">
                        <td colSpan={13} className="border border-gray-300 p-2 text-right text-xs uppercase tracking-wide">Total R&M of {cat}</td>
                        <td className="border border-gray-300 p-2 text-right text-blue-700">{catTotalRM.toLocaleString()}</td>
                        <td className="border border-gray-300 p-2 text-right">{catTotalExp.toLocaleString()}</td>
                        <td className={`border border-gray-300 p-2 text-right ${catTotalBal < 0 ? 'text-red-600' : 'text-green-600'}`}>{catTotalBal.toLocaleString()}</td>
                        <td className="border border-gray-300 action-col"></td>
                    </tr>
                )}
            </React.Fragment>
        );
    };

    return (
        <div id="view-budget" className="content-section">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex flex-col">
                <div className="flex justify-between items-center mb-6 shrink-0 no-print">
                    <h5 className="text-xl font-bold text-ncp-primary">R & M Budget Plan</h5>
                    <button className="bg-ncp-primary text-white py-2 px-4 rounded hover:bg-ncp-dark transition shadow-sm font-medium text-sm no-print" onClick={onAdd}>
                        <i className="fas fa-plus me-2"></i> Add Vehicle Plan
                    </button>
                </div>

                <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-sm bg-slate-50/50">
                    <table className="w-full border-collapse text-xs font-sans min-w-[1400px]">
                         <thead className="bg-white">
                            <tr className="bg-white border-b border-gray-200">
                                <th colSpan={18} className="p-4 text-center">
                                    <div className="text-xl font-bold text-ncp-primary uppercase tracking-wide">R & M PLAN (FY-2024-25)</div>
                                    <div className="text-sm font-bold text-slate-600 mt-1">80% Distribution of Allocation for Vehicles</div>
                                </th>
                            </tr>
                            <tr className="bg-gray-100 text-slate-700 uppercase font-bold tracking-wider">
                                <th className="border border-gray-300 p-3 text-center align-middle bg-gray-100" rowSpan={3}>Sr.</th>
                                <th className="border border-gray-300 p-3 text-center align-middle bg-gray-100" rowSpan={3}>Veh Reg No</th>
                                <th className="border border-gray-300 p-3 text-center align-middle bg-gray-100" rowSpan={3}>Make & Type</th>
                                <th className="border border-gray-300 p-2 text-center bg-gray-100" colSpan={3}>Cost of Oil Change with GST</th>
                                <th className="border border-gray-300 p-2 text-center bg-gray-100" colSpan={7}>Spare Parts Cost - Allocated Budget</th>
                                <th className="border border-gray-300 p-3 text-center align-middle bg-gray-100" rowSpan={2}>Total R&M Cost</th>
                                <th className="border border-gray-300 p-3 text-center align-middle bg-gray-100" rowSpan={2}>Exp Upto Date</th>
                                <th className="border border-gray-300 p-3 text-center align-middle bg-gray-100" rowSpan={2}>Balance</th>
                                <th className="border border-gray-300 p-3 w-10 align-middle action-col bg-gray-100" rowSpan={3}></th>
                            </tr>
                            <tr className="bg-gray-100 text-slate-600 font-bold tracking-wider">
                                <th className="border border-gray-300 p-2 text-slate-500 font-medium bg-gray-100">Rate</th>
                                <th className="border border-gray-300 p-2 text-slate-500 font-medium bg-gray-100">Qty</th>
                                <th className="border border-gray-300 p-2 text-slate-700 bg-gray-100">Total</th>
                                <th className="border border-gray-300 p-2 text-slate-500 font-medium bg-gray-100">Tyres</th>
                                <th className="border border-gray-300 p-2 text-slate-500 font-medium bg-gray-100">Susp Work</th>
                                <th className="border border-gray-300 p-2 text-slate-500 font-medium bg-gray-100">Leather/AC</th>
                                <th className="border border-gray-300 p-2 text-slate-500 font-medium bg-gray-100">Eng O/H</th>
                                <th className="border border-gray-300 p-2 text-slate-500 font-medium bg-gray-100">Cosmetics</th>
                                <th className="border border-gray-300 p-2 text-slate-500 font-medium bg-gray-100">Misc</th>
                                <th className="border border-gray-300 p-2 text-slate-700 bg-gray-100">Total</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white">
                            {categories.map(cat => renderCategory(cat))}
                        </tbody>
                        <tfoot className="border-t-2 border-slate-300 bg-slate-100">
                            <tr className="text-slate-800 font-bold text-sm">
                                <td colSpan={13} className="border border-gray-300 p-4 text-right uppercase tracking-wider">Total Cost (80% Share of R&M)</td>
                                <td className="border border-gray-300 p-4 text-right text-blue-700 text-lg">{grandTotalRM.toLocaleString()}</td>
                                <td className="border border-gray-300 p-4 text-right text-slate-700 text-lg">{grandTotalExp.toLocaleString()}</td>
                                <td className={`border border-gray-300 p-4 text-right text-lg ${grandTotalBal < 0 ? 'text-red-600' : 'text-green-600'}`}>{grandTotalBal.toLocaleString()}</td>
                                <td className="border border-gray-300 action-col"></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default BudgetView;
