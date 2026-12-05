#![no_std]
use soroban_sdk::{contract, contracterror, contractimpl, contracttype, Address, Env, String};

#[contracttype]
#[derive(Clone)]
enum Key { Next, Member(Address), Owner(u32) }

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error { AlreadyMember = 1, NonTransferable = 2, SupplyExhausted = 3 }

#[contract]
pub struct Membership;
#[contractimpl]
impl Membership {
    pub fn enroll(env: Env, holder: Address) -> Result<u32, Error> {
        holder.require_auth();
        let members = env.storage().persistent();
        let key = Key::Member(holder.clone());
        if members.has(&key) { return Err(Error::AlreadyMember); }
        let next: u32 = env.storage().instance().get(&Key::Next).unwrap_or(0);
        let id = next.checked_add(1).ok_or(Error::SupplyExhausted)?;
        env.storage().instance().set(&Key::Next, &id);
        env.storage().instance().extend_ttl(100_000, 400_000);
        let owner = Key::Owner(id);
        members.set(&key, &id);
        members.set(&owner, &holder);
        members.extend_ttl(&key, 100_000, 400_000);
        members.extend_ttl(&owner, 100_000, 400_000);
        Ok(id)
    }
    pub fn membership(env: Env, holder: Address) -> Option<u32> {
        env.storage().persistent().get(&Key::Member(holder))
    }
    pub fn owner(env: Env, id: u32) -> Option<Address> {
        env.storage().persistent().get(&Key::Owner(id))
    }
    pub fn name(env: Env) -> String { String::from_str(&env, "Terrua Club de Vino") }
    pub fn transfer(_env: Env, _from: Address, _to: Address, _id: u32) -> Result<(), Error> {
        Err(Error::NonTransferable)
    }
}
