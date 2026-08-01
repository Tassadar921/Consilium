export default class BaseRepository {
    Model;
    constructor(Model) {
        this.Model = Model;
    }
    async find(id, preload = [], trx) {
        let query = trx ? this.Model.query({ client: trx }) : this.Model.query();
        query.where('id', id);
        preload.forEach((relation) => query.preload(relation));
        return await query.first();
    }
    async findOneBy(conditions, preload = [], trx) {
        const query = trx ? this.Model.query({ client: trx }) : this.Model.query();
        this.applyConditions(query, conditions);
        if (preload && preload.length) {
            preload.forEach((relation) => query.preload(relation));
        }
        return await query.first();
    }
    async findBy(conditions, preload = [], trx) {
        const query = trx ? this.Model.query({ client: trx }) : this.Model.query();
        this.applyConditions(query, conditions);
        preload.forEach((relation) => query.preload(relation));
        return query;
    }
    async all(preload = [], trx) {
        const query = trx ? this.Model.query({ client: trx }) : this.Model.query();
        preload.forEach((relation) => query.preload(relation));
        return query;
    }
    async firstOrCreate(searchPayload, savePayload, trx) {
        const finalSavePayload = savePayload ?? searchPayload;
        return trx ? await this.Model.firstOrCreate(searchPayload, finalSavePayload, { client: trx }) : await this.Model.firstOrCreate(searchPayload, finalSavePayload);
    }
    async findOrCreateMany(payloads, trx) {
        return await Promise.all(payloads.map(({ searchPayload, savePayload }) => {
            const finalSavePayload = savePayload ?? searchPayload;
            return trx ? this.Model.firstOrCreate(searchPayload, finalSavePayload, { client: trx }) : this.Model.firstOrCreate(searchPayload, finalSavePayload);
        }));
    }
    async firstOrNew(searchPayload, savePayload, trx) {
        const finalSavePayload = savePayload ?? searchPayload;
        return trx ? await this.Model.firstOrNew(searchPayload, finalSavePayload, { client: trx }) : await this.Model.firstOrNew(searchPayload, finalSavePayload);
    }
    async firstOrFail(conditions = {}, preload = [], trx) {
        const query = trx ? this.Model.query({ client: trx }) : this.Model.query();
        if (Object.keys(conditions).length > 0) {
            this.applyConditions(query, conditions);
        }
        if (preload.length) {
            preload.forEach((relation) => query.preload(relation));
        }
        return query.firstOrFail();
    }
    async create(payload, trx) {
        return trx ? await this.Model.create(payload, { client: trx }) : await this.Model.create(payload);
    }
    isStrictValue(value) {
        return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' || (Array.isArray(value) && value.every(this.isStrictValue));
    }
    applyConditions(query, conditions) {
        for (const [field, value] of Object.entries(conditions)) {
            if (value === undefined) {
                query.andWhereNull(field);
            }
            else if (this.isStrictValue(value)) {
                query.andWhere(field, value);
            }
        }
    }
}
