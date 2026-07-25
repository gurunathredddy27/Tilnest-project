

// "use client";

// import Link from "next/link";
// import { usePathname } from "next/navigation";

// export default function Sidebar() {
//   const pathname = usePathname();

//   const menu = [
//     { name: "Dashboard", path: "/dashboard" },
//     { name: "Clients", path: "/clients" },
//     { name: "Employees", path: "/employees" },
//     { name: "Consultants", path: "/consultants" },
//     { name: "Settings", path: "/settings" },
//   ];

//   return (
//     <div className="w-64 h-screen bg-gray-900 text-white p-5 fixed left-0 top-0">
//       <h2 className="text-xl font-bold mb-6">Marketing Panel</h2>

//       <nav className="space-y-3">
//         {menu.map((item) => (
//           <Link
//             key={item.path}
//             href={item.path}
//             className={`block p-2 rounded ${
//               pathname === item.path
//                 ? "bg-blue-600"
//                 : "hover:bg-gray-700"
//             }`}
//           >
//             {item.name}
//           </Link>
//         ))}
//       </nav>
//     </div>
//   );
// }

// DONT USE THIS LAYOUT, IT CAUSES ISSUES WITH NEXT-AUTH.
//  AND THE SIDE BAR IS NOT NEEDED FOR THIS MVP, SO JUST USE A SIMPLE DIV LAYOUT INSTEAD.