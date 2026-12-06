#![no_std]
use soroban_sdk::{contract, contracterror, contractevent, contractimpl, contracttype, Address, Env};

#[contracttype]
#[derive(Clone)]
pub enum Key {
    Session(Address, u32, u32),
}

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum DemoError {
    InvalidActivity = 1,
    AlreadyRecorded = 2,
    NotRecorded = 3,
    AlreadyRedeemed = 4,
}

#[contractevent(topics = ["recorded"])]
pub struct Recorded {
    #[topic]
    pub participant: Address,
    #[topic]
    pub activity: u32,
    pub run: u32,
}

#[contractevent(topics = ["redeemed"])]
pub struct Redeemed {
    #[topic]
    pub participant: Address,
    #[topic]
    pub activity: u32,
    pub run: u32,
}

#[contract]
pub struct TerruaExperience;

fn key(participant: &Address, activity: u32, run: u32) -> Result<Key, DemoError> {
    if !(1..=5).contains(&activity) {
        return Err(DemoError::InvalidActivity);
    }
    Ok(Key::Session(participant.clone(), activity, run))
}

#[contractimpl]
impl TerruaExperience {
    /// Write an explicitly synthetic activity, authorized by its demo participant.
    pub fn record(env: Env, participant: Address, activity: u32, run: u32) -> Result<u32, DemoError> {
        let k = key(&participant, activity, run)?;
        participant.require_auth();
        let data = env.storage().persistent();
        if data.has(&k) {
            return Err(DemoError::AlreadyRecorded);
        }
        data.set(&k, &1u32);
        Recorded { participant, activity, run }.publish(&env);
        Ok(1)
    }

    /// Mark the demo benefit as consumed once for this participant/activity/run.
    pub fn redeem(env: Env, participant: Address, activity: u32, run: u32) -> Result<u32, DemoError> {
        let k = key(&participant, activity, run)?;
        participant.require_auth();
        let data = env.storage().persistent();
        match data.get::<_, u32>(&k) {
            Some(1) => {
                data.set(&k, &2u32);
                Redeemed { participant, activity, run }.publish(&env);
                Ok(2)
            }
            Some(2) => Err(DemoError::AlreadyRedeemed),
            _ => Err(DemoError::NotRecorded),
        }
    }

    pub fn status(env: Env, participant: Address, activity: u32, run: u32) -> Result<u32, DemoError> {
        Ok(env.storage().persistent().get(&key(&participant, activity, run)?).unwrap_or(0))
    }
}
