import { type ExtractModelRelations } from '@adonisjs/lucid/types/relations';
import { type TransactionClientContract } from '@adonisjs/lucid/types/database';
import { type ModelAttributes } from '@adonisjs/lucid/types/model';
import { type LucidModel } from '@adonisjs/lucid/types/model';
export default class BaseRepository<T extends LucidModel> {
    protected Model: T;
    constructor(Model: T);
    find(id: number | string, preload?: ExtractModelRelations<InstanceType<T>>[], trx?: TransactionClientContract): Promise<InstanceType<T> | null>;
    findOneBy(conditions: Partial<ModelAttributes<InstanceType<T>>>, preload?: ExtractModelRelations<InstanceType<T>>[], trx?: TransactionClientContract): Promise<InstanceType<T> | null>;
    findBy(conditions: Partial<ModelAttributes<InstanceType<T>>>, preload?: ExtractModelRelations<InstanceType<T>>[], trx?: TransactionClientContract): Promise<InstanceType<T>[]>;
    all(preload?: ExtractModelRelations<InstanceType<T>>[], trx?: TransactionClientContract): Promise<InstanceType<T>[]>;
    firstOrCreate(searchPayload: Partial<ModelAttributes<InstanceType<T>>>, savePayload?: Partial<ModelAttributes<InstanceType<T>>>, trx?: TransactionClientContract): Promise<InstanceType<T>>;
    findOrCreateMany(payloads: {
        searchPayload: Partial<ModelAttributes<InstanceType<T>>>;
        savePayload?: Partial<ModelAttributes<InstanceType<T>>>;
    }[], trx?: TransactionClientContract): Promise<InstanceType<T>[]>;
    firstOrNew(searchPayload: Partial<ModelAttributes<InstanceType<T>>>, savePayload?: Partial<ModelAttributes<InstanceType<T>>>, trx?: TransactionClientContract): Promise<InstanceType<T>>;
    firstOrFail(conditions?: Partial<ModelAttributes<InstanceType<T>>>, preload?: ExtractModelRelations<InstanceType<T>>[], trx?: TransactionClientContract): Promise<InstanceType<T>>;
    create(payload: Partial<ModelAttributes<InstanceType<T>>>, trx?: TransactionClientContract): Promise<InstanceType<T>>;
    private isStrictValue;
    private applyConditions;
}
