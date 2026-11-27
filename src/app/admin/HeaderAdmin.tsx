"use client";

import Link from "next/link";
import Logo from '../../../public/logo-color.png'
import { LogoutButton } from "./admin-actions";
import './header-admin.css'

const HeaderAdmin = () => {
  return (
                  <header className="admin-header">
                                <Link href="/admin" className="articles-back">
          ← Retour au tableau de bord
        </Link>
            <img src={Logo.src} alt="" className="logo-admin"/>
        <div>
        <LogoutButton />
        <Link
          href="/admin/articles/nouveau"
          className="articles-create-button">
          <span aria-hidden="true">＋</span>
          Nouvel article
        </Link>
        </div>
      </header>
  )
}

export default HeaderAdmin