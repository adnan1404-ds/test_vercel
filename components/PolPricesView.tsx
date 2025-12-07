
import React from 'react';
import { Database, GenericRecord } from '../types';

interface PolPricesViewProps {
    db: Database;
    onAdd: () => void;
    onEdit: (index: number) => void;
    onDelete: (index: number) => void;
    onDirectAdd: (defaultValues: GenericRecord) => void;
}

const PolPricesView: React.FC<PolPricesViewProps> = ({ db, onAdd, onEdit, onDelete, onDirectAdd }) => {
    // Sort data by date (Ascending)
    const sortedData = [...(db.pol_prices || [])]
        .map((r, i) => ({...r, originalIndex: i} as GenericRecord & { originalIndex: number }))
        .sort((a, b) => new Date(a.date as string).getTime() - new Date(b.date as string).getTime());

    // Determine fiscal year range for header based on data, or default
    const currentYear = new Date().getFullYear();
    const rangeText = `from 1 Jul ${currentYear} to Jun ${currentYear + 1}`;

    return (
        <div id="view-pol-prices" className="content-section">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex flex-col">
                <div className="flex justify-between items-center mb-6 no-print shrink-0">
                    <h5 className="text-xl font-bold text-ncp-primary">POL Prices Management</h5>
                    <button className="bg-ncp-primary text-white py-2 px-4 rounded hover:bg-ncp-dark transition shadow-sm font-medium text-sm" onClick={onAdd}>
                        <i className="fas fa-plus me-2"></i> Add New Price
                    </button>
                </div>

                <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-inner bg-slate-50/50">
                    <table className="w-full border-collapse border-collapse text-sm text-center relative">
                        <thead className="bg-white">
                            {/* Title Row */}
                             <tr className="bg-white border-b border-gray-200">
                                <th colSpan={7} className="p-4 text-center">
                                    <div className="text-xl font-bold text-ncp-primary uppercase tracking-wide">POL Prices</div>
                                    <div className="text-sm font-bold text-slate-600 mt-1">Market Rates & Private Usage</div>
                                </th>
                            </tr>
                            {/* Header Row 1 */}
                            <tr className="bg-gray-100 uppercase text-xs font-bold text-slate-700">
                                <th className="border border-gray-300 p-2 bg-white"></th>
                                <th className="border border-gray-300 p-2 font-bold text-sm bg-gray-50" colSpan={2}>POL Price</th>
                                <th className="border border-gray-300 p-2 bg-white w-4"></th>
                                <th className="border border-gray-300 p-2 font-bold text-sm bg-gray-50" colSpan={2}>Pvt Use Rate</th>
                                <th className="border border-gray-300 p-2 bg-white no-print action-col"></th>
                            </tr>
                            {/* Header Row 2 */}
                            <tr className="bg-gray-100 uppercase text-xs font-bold text-slate-700">
                                <th className="border border-gray-300 p-2 bg-white"></th>
                                <th className="border border-gray-300 p-2 bg-gray-50 font-bold" colSpan={2}>{rangeText}</th>
                                <th className="border border-gray-300 p-2 bg-white"></th>
                                <th className="border border-gray-300 p-2 bg-gray-50 font-bold" colSpan={2}>50% of Fuel Price</th>
                                <th className="border border-gray-300 p-2 bg-white no-print action-col"></th>
                            </tr>
                            {/* Header Row 3 */}
                            <tr className="bg-slate-800 text-white uppercase text-xs font-bold tracking-wider">
                                <th className="border border-slate-600 p-3 min-w-[120px]">Date</th>
                                <th className="border border-slate-600 p-3 min-w-[100px]">Petrol</th>
                                <th className="border border-slate-600 p-3 min-w-[100px]">Diesel</th>
                                <th className="border border-slate-600 p-3 bg-white border-y-0"></th>
                                <th className="border border-slate-600 p-3 min-w-[100px]">Petrol</th>
                                <th className="border border-slate-600 p-3 min-w-[100px]">Diesel</th>
                                <th className="border border-slate-600 p-3 no-print action-col">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white">
                            {sortedData.length === 0 ? (
                                <tr><td colSpan={7} className="p-8 text-slate-400 border border-gray-300 italic">No price records found. Click "Add New Price" to start.</td></tr>
                            ) : sortedData.map((row, i) => {
                                const petrol = Number(row.petrol || 0);
                                const diesel = Number(row.diesel || 0);
                                const pvtPetrol = petrol * 0.5;
                                const pvtDiesel = diesel * 0.5;
                                
                                const dateObj = new Date(row.date as string);
                                const dateStr = isNaN(dateObj.getTime()) ? (row.date as string) : dateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

                                return (
                                    <tr key={i} className="hover:bg-yellow-50 transition-colors">
                                        <td className="border border-gray-300 p-2 font-bold text-slate-700">{dateStr}</td>
                                        <td className="border border-gray-300 p-2">{petrol.toFixed(2)}</td>
                                        <td className="border border-gray-300 p-2">{diesel.toFixed(2)}</td>
                                        <td className="border-x border-gray-300 p-2 bg-gray-100"></td>
                                        <td className="border border-gray-300 p-2 font-bold text-ncp-primary">{pvtPetrol.toFixed(2)}</td>
                                        <td className="border border-gray-300 p-2 font-bold text-ncp-primary">{pvtDiesel.toFixed(2)}</td>
                                        <td className="border border-gray-300 p-2 no-print action-col">
                                            <button className="text-blue-600 mr-3 hover:text-blue-800" onClick={() => onEdit(row.originalIndex)}><i className="fas fa-edit"></i></button>
                                            <button className="text-red-600 hover:text-red-800" onClick={() => onDelete(row.originalIndex)}><i className="fas fa-trash"></i></button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <div className="mt-6 text-center no-print">
                    <button className="bg-ncp-gold text-ncp-primary font-bold py-2 px-6 rounded hover:bg-yellow-400" onClick={() => window.print()}>
                        <i className="fas fa-print me-2"></i> Print Price List
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PolPricesView;
